// The shadow of the lanyard alone, so that it can swing along: node scripts/pack-shadow.mjs
//
// assets/shadow/with_*.exr is the light on the wall behind the desk with the lanyard on the rack, assets/light/d_wall_desk_*.exr
// the same without it. What is left of the light where they differ goes to src/objects/shadow.json, as a picture with one strip each.
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { FloatType } from 'three'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'

const WALL = [3, 2.8] // metres; its light map covers all of it
const LAMPS = [['room', 'with_room'], ['sky', 'with_sky']]
const LAYERS = ['room', 'sky', 'low', 'high', 'lamp', 'bounce']
// Where the shadows are, from the foot of the wall and its middle, and how far they lie from what throws them.
const STRIPS = [
  { layer: 'room', middle: 0.0, wide: 0.18, foot: 0.70, top: 1.36, off: [0.098, -0.024], edge: [-0.043, 1] },
  { layer: 'sky', middle: 0.0, wide: 0.18, foot: 0.70, top: 1.36, off: [0.098, -0.024], edge: [-1, 1] },
  { layer: 'room', middle: -0.078, wide: 0.10, foot: 0.54, top: 1.20, off: [0.020, -0.170], edge: [-1, -0.043] },
]
const [W, H] = [60, 224]

const loader = new EXRLoader().setDataType(FloatType)
function read(path) {
  const bytes = readFileSync(new URL(`../assets/${path}.exr`, import.meta.url))
  const { data, width, height } = loader.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))
  const step = data.length / (width * height)
  /** Brightness at a place on the wall; the first row is its foot. */
  return (x, y) => {
    const [u, v] = [(x / WALL[0] + 0.5) * width - 0.5, (y / WALL[1]) * height - 0.5]
    const [i, j] = [Math.floor(u), Math.floor(v)]
    const at = (a, b) => { const k = (b * width + a) * step; return 0.3 * data[k] + 0.6 * data[k + 1] + 0.1 * data[k + 2] }
    const mix = (a, b, t) => a + (b - a) * t
    return mix(mix(at(i, j), at(i + 1, j), u - i), mix(at(i, j + 1), at(i + 1, j + 1), u - i), v - j)
  }
}
const bare = Object.fromEntries(LAYERS.map((l) => [l, read(`light/d_wall_desk_${l}`)]))
const with_ = Object.fromEntries(LAMPS.map(([l, f]) => [l, read(`shadow/${f}`)]))
const soft = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k) }

const picture = Buffer.alloc(W * STRIPS.length * H)
const strips = STRIPS.map(({ layer, middle, wide, foot, top, off, edge }, n) => {
  const sums = Object.fromEntries(LAYERS.map((l) => [l, 0]))
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const [x, y] = [middle + ((i + 0.5) / W - 0.5) * wide, top - ((j + 0.5) / H) * (top - foot)]
    for (const l of LAYERS) sums[l] += bare[l](x, y) / (W * H)
    // Nothing at the edges, and nothing of the shadow beside it.
    const near = soft(Math.min(i + 0.5, W - i - 0.5) / 7) * soft(Math.min(j + 0.5, H - j - 0.5) / 7) * soft((x - edge[0]) / 0.012 + 0.5) * soft((edge[1] - x) / 0.012 + 0.5)
    const left = with_[layer](x, y) / Math.max(1e-4, bare[layer](x, y))
    picture[j * W * STRIPS.length + n * W + i] = Math.round(255 * Math.min(1, Math.max(0, (1 - left) * near)))
  }
  return { layer, middle, wide, foot, top, off, light: Object.fromEntries(Object.entries(sums).map(([l, v]) => [l, +v.toFixed(4)])) }
})
const webp = await sharp(picture, { raw: { width: W * STRIPS.length, height: H, channels: 1 } }).webp({ quality: 88, effort: 6 }).toBuffer()
writeFileSync(new URL('../src/objects/shadow.json', import.meta.url), JSON.stringify({ strips, picture: `data:image/webp;base64,${webp.toString('base64')}` }, null, 1) + '\n')
await sharp(picture, { raw: { width: W * STRIPS.length, height: H, channels: 1 } }).resize(W * 9, H * 3).png().toFile(process.argv[2] ?? '/dev/null').catch(() => {})
console.log('src/objects/shadow.json', webp.length, 'bytes of picture', strips.map((s) => JSON.stringify(s.light)).join('\n'))
