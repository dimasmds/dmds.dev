// Makes the first visit short: node scripts/pack-room.mjs
//
// Reads assets/models/realism.glb and writes public/room/models/room.bin, the same model with its large pictures much
// smaller, deflated as a whole. Those pictures also go to public/room/models/<name>.webp in full. src/room/RoomLoader.ts
// unpacks the one, and swaps in the others once the visitor is inside.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { deflateRawSync } from 'node:zlib'
import sharp from 'sharp'

const [from, to] = ['../assets/models/', '../public/room/models/'].map((at) => new URL(at, import.meta.url).pathname)
const LARGE = 90_000 // bytes
const glb = readFileSync(`${from}realism.glb`)
const start = 20 + glb.readUInt32LE(12)
const model = JSON.parse(glb.subarray(20, start).toString())
const shapes = glb.subarray(start + 8)

const pictures = new Map()
for (const { name, bufferView } of model.images) {
  const { byteOffset = 0, byteLength } = model.bufferViews[bufferView]
  if (byteLength < LARGE) continue
  const full = shapes.subarray(byteOffset, byteOffset + byteLength)
  const { width } = await sharp(full).metadata()
  const soft = await sharp(full).resize(Math.round(width / (byteLength > 5 * LARGE ? 3 : 2))).webp({ quality: name.endsWith('_nor') ? 78 : 70, effort: 6, smartSubsample: true }).toBuffer()
  pictures.set(bufferView, { name, full, soft })
}

// The same buffer again, with the small pictures in the place of the large ones.
const parts = []
let end = 0
for (const [i, view] of model.bufferViews.entries()) {
  const packed = view.extensions?.EXT_meshopt_compression ?? view.extensions?.KHR_meshopt_compression
  const at = packed ?? view
  if (at.buffer !== 0) throw new Error('a part of the model is somewhere else')
  const bytes = pictures.get(i)?.soft ?? shapes.subarray(at.byteOffset ?? 0, (at.byteOffset ?? 0) + at.byteLength)
  Object.assign(at, { byteOffset: end, byteLength: bytes.length })
  const room = (4 - (bytes.length % 4)) % 4
  parts.push(bytes, Buffer.alloc(room))
  end += bytes.length + room
}
model.buffers[0].byteLength = end
model.asset.extras = { ...model.asset.extras, sharp: [...pictures.values()].map(({ name }) => name) }

const words = Buffer.from(JSON.stringify(model))
const json = Buffer.concat([words, Buffer.alloc((4 - (words.length % 4)) % 4, ' ')])
const head = (...numbers) => Buffer.from(new Uint32Array(numbers).buffer)
const whole = Buffer.concat([head(0x46546c67, 2, 28 + json.length + end, json.length, 0x4e4f534a), json, head(end, 0x004e4942), ...parts])
for (const old of readdirSync(to)) if (/\.(webp|bin)$/.test(old)) rmSync(to + old)
writeFileSync(`${to}room.bin`, deflateRawSync(whole, { level: 9, memLevel: 9 }))
for (const { name, full } of pictures.values()) writeFileSync(`${to}${name}.webp`, full)
const size = (n) => `${(n / 1e6).toFixed(2)} MB`
console.log('room.bin', size(readFileSync(`${to}room.bin`).length), 'of', size(glb.length), '| soft pictures', size([...pictures.values()].reduce((n, p) => n + p.soft.length, 0)), 'of', size([...pictures.values()].reduce((n, p) => n + p.full.length, 0)))
