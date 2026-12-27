// Turns the baked light into small pictures for the web: node scripts/pack-light.mjs [--all]
//
// Reads assets/light/*.exr and writes public/room/light/<name>.webp, plus <name>.small.webp at half the
// width and height, which loads first. All layers of one object are stacked in one picture.
//
// Light has a far wider range than a picture can hold. So each cell of 16 x 16 pixels has its own
// brightness, stored after the picture itself (viewers ignore that part), and the picture holds the
// square root of the light divided by that brightness. src/light/unpackLight.ts puts them together again.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { deflateRawSync } from 'node:zlib'
import sharp from 'sharp'
import { FloatType } from 'three'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'
import { CELL, scaleAt, STOPS } from '../src/light/lightCells.ts'

const [from, to] = [new URL('../assets/light/', import.meta.url), new URL('../public/room/light/', import.meta.url)]
// Made of long narrow parts.
const SPECKED = ['d_piano', 'd_piano_keys', 'd_chair_desk', 'd_shelf', 'd_window']
// Beside light strips or the piano lamp. What is brighter than this looks white anyway, and next to it in the picture
// little would be left for the soft light.
const WHITE = { d_shelf: 3, d_piano_things: 3 }
// What comes back from the walls when the sun is low or high: half as wide and high as the rest.
const SOFT = ['low', 'high']
const kind = /\.(day|sun)$/
const all = process.argv.includes('--all')
const loader = new EXRLoader().setDataType(FloatType)

function read(file) {
  const bytes = readFileSync(new URL(file, from))
  const { data, width, height } = loader.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))
  const step = data.length / (width * height)
  const light = new Float32Array(width * height * 3)
  for (let i = 0; i < width * height; i++) for (let k = 0; k < 3; k++) light[i * 3 + k] = Math.max(0, data[i * step + k])
  return { light, width, height }
}

/**
 * Soft light has no small bright dashes, but the bake leaves some on narrow parts. A pixel is part of
 * one when it is much brighter than a few pixels before and after it in one direction, where it is equally
 * light on both sides, and the brightness does not go on in the other direction either.
 */
function removeSpecks(map) {
  const { light, width, height } = map
  const luma = (i) => light[i * 3] * 0.3 + light[i * 3 + 1] * 0.6 + light[i * 3 + 2] * 0.1
  let count = 0
  for (let round = 0; round < 2; round++) {
    const fixes = []
    for (let y = 15; y < height - 15; y++) {
      for (let x = 15; x < width - 15; x++) {
        const i = y * width + x
        const v = luma(i)
        if (v < 0.01) continue
        search: for (const [step, side] of [[width, 1], [1, width]]) {
          for (const k of [2, 3, 5]) {
            const [a, b] = [i - k * step, i + k * step]
            const [before, after] = [luma(a), luma(b)]
            const most = Math.max(before, after)
            if (v < 1.35 * most || most > 2 * Math.min(before, after) || most < 0.03 * v) continue
            if (luma(i - 15 * side) > 0.75 * v || luma(i + 15 * side) > 0.75 * v) continue
            fixes.push([i, a, b])
            break search
          }
        }
      }
    }
    count += fixes.length
    const colours = fixes.map(([, a, b]) => [0, 1, 2].map((c) => (light[a * 3 + c] + light[b * 3 + c]) / 2))
    fixes.forEach(([i], n) => light.set(colours[n], i * 3))
  }
  return count
}

/** The desk top without the things that can be picked up goes where its light map has room left. */
function addPatches(desk, layer) {
  JSON.parse(readFileSync(new URL('scene.json', to))).desk.patches.forEach(({ at, size }, i) => {
    const { light, width, height } = read(`d_desk_patch${i + 1}_${layer}.exr`)
    const part = SOFT.includes(layer) ? 0.5 : 1
    const [w, h] = size.map((n) => n * part)
    if (width !== w || height !== h) throw new Error(`patch ${i + 1} of the desk is out of date: bake d_desk again`)
    for (let y = 0; y < h; y++) desk.light.set(light.subarray(y * w * 3, (y + 1) * w * 3), ((at[1] * part + y) * desk.width + at[0] * part) * 3)
  })
}

function halve({ light, width, height }) {
  const [w, h] = [width / 2, height / 2]
  const small = new Float32Array(w * h * 3)
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let k = 0; k < 3; k++, i++) {
        const j = (2 * y * width + 2 * x) * 3 + k
        small[i] = (light[j] + light[j + 3] + light[j + width * 3] + light[j + width * 3 + 3]) / 4
      }
    }
  }
  return { light: small, width: w, height: h }
}

/** One byte per cell: how bright it and its neighbours get, in stops. */
function cellsOf({ light, width, height }) {
  const [w, h] = [width / CELL, height / CELL]
  const most = new Float32Array(w * h)
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 3) {
      const c = Math.floor(y / CELL) * w + Math.floor(x / CELL)
      most[c] = Math.max(most[c], light[i], light[i + 1], light[i + 2])
    }
  }
  const cells = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let max = 1e-6
      for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) max = Math.max(max, most[v * w + u])
      cells[y * w + x] = Math.min(255, Math.max(0, Math.ceil(((Math.log2(max) - STOPS.from) / STOPS.range) * 255)))
    }
  }
  return cells
}

async function write(name, layers) {
  const { width, height } = layers[0]
  const picture = Buffer.alloc(width * height * 3 * layers.length)
  const cells = layers.map(cellsOf)
  layers.forEach(({ light }, l) => {
    const scale = scaleAt(cells[l], width, height)
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const s = scale(x, y)
        for (let k = 0; k < 3; k++, i++) picture[l * width * height * 3 + i] = Math.min(255, Math.round(255 * Math.sqrt(light[i] / s)))
      }
    }
  })
  const webp = await sharp(picture, { raw: { width, height: height * layers.length, channels: 3 } }).webp({ quality: 88, effort: 5, smartSubsample: true }).toBuffer()
  const bytes = Buffer.concat([webp, deflateRawSync(Buffer.concat(cells), { level: 9 })])
  writeFileSync(new URL(`${name}.webp`, to), bytes)
  return bytes.length
}

const groups = new Map()
for (const file of readdirSync(from).filter((f) => f.endsWith('.exr'))) {
  if (file.startsWith('d_desk_patch')) continue // goes into d_desk
  const probe = file.startsWith('probe_')
  const name = file.slice(0, file.lastIndexOf('_'))
  // Daylight apart, as it is only fetched when the sun is up.
  if (file.endsWith('_sky.exr')) groups.set(`${name}.day`, { name: `${name}.day`, probe, files: [file] })
  else if (SOFT.some((layer) => file.endsWith(`_${layer}.exr`))) groups.set(`${name}.sun`, { name: `${name}.sun`, files: SOFT.map((layer) => `${name}_${layer}.exr`) })
  else groups.set(name, { name, probe, files: (probe ? ['lamp', 'room'] : ['lamp', 'bounce', 'room']).map((layer) => `${name}_${layer}.exr`) })
}
const time = (url) => (existsSync(url) ? statSync(url).mtimeMs : 0)
const sizes = await Promise.all([...groups.values()].map(async ({ name, probe, files }) => {
  const desk = name.replace(kind, '') === 'd_desk'
  const sources = desk ? files.flatMap((f) => [f, f.replace('d_desk_', 'd_desk_patch1_')]) : files
  if (!all && sources.every((f) => time(new URL(f, from)) < time(new URL(`${name}.webp`, to)))) return [0, 0]
  const layers = files.map(read)
  if (desk) files.forEach((file, i) => addPatches(layers[i], file.slice('d_desk_'.length, -'.exr'.length)))
  if (SPECKED.includes(name.replace(kind, ''))) for (const [i, file] of files.entries()) if (!file.endsWith('_lamp.exr')) removeSpecks(layers[i])
  const white = WHITE[name.replace(kind, '')]
  if (white) for (const { light } of layers) for (let i = 0; i < light.length; i++) light[i] = Math.min(white, light[i])
  return [await write(name, layers), probe || name.endsWith('.sun') ? 0 : await write(`${name}.small`, layers.map(halve))]
}))
const sum = (i) => (sizes.reduce((all, s) => all + s[i], 0) / 1e6).toFixed(1)
console.log(`light packed: ${sum(0)} MB, and ${sum(1)} MB for the first look`)
