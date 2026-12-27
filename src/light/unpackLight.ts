import { CELL, scaleAt } from './lightCells'

/** A picture made by scripts/pack-light.mjs, with `layers` maps on top of each other. */
export type LightJob = { id: number; buffer: ArrayBuffer; layers: number }
/** Four bytes per pixel, one layer after the other. */
export type LightResult = { id: number; data?: Uint32Array<ArrayBuffer>; width: number; height: number; error?: string }

/** Pack red, green, blue into 32 bits: 9 bits each and a shared 5-bit exponent. */
function pack(r: number, g: number, b: number) {
  const max = Math.max(r, g, b)
  if (max < 1e-7) return 0
  // clz32 of the scaled value gives floor(log2) without calling Math.log2.
  let e = Math.max(0, 31 - Math.clz32(max * 32768) + 1)
  let scale = 2 ** (24 - e)
  if (Math.round(max * scale) > 511) scale = 2 ** (24 - ++e)
  return ((e << 27) | (Math.round(b * scale) << 18) | (Math.round(g * scale) << 9) | Math.round(r * scale)) >>> 0
}

const SQUARE = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2)

export async function unpack({ buffer, layers }: Omit<LightJob, 'id'>) {
  // The brightness of the cells follows after the picture.
  const end = new DataView(buffer).getUint32(4, true) + 8
  const inflated = new Blob([buffer.slice(end)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  const [cells, bitmap] = await Promise.all([
    new Response(inflated).arrayBuffer(),
    createImageBitmap(new Blob([buffer.slice(0, end)], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }),
  ])
  const { width } = bitmap
  const height = bitmap.height / layers
  const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!
  const data = new Uint32Array(width * height * layers)
  const count = (width / CELL) * (height / CELL)
  for (let layer = 0, i = 0; layer < layers; layer++) {
    context.drawImage(bitmap, 0, -layer * height)
    const pixels = context.getImageData(0, 0, width, height).data
    const scale = scaleAt(new Uint8Array(cells, layer * count, count), width, height)
    for (let y = 0, p = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i++, p += 4) {
        const s = scale(x, y)
        data[i] = pack(SQUARE[pixels[p]] * s, SQUARE[pixels[p + 1]] * s, SQUARE[pixels[p + 2]] * s)
      }
    }
  }
  bitmap.close()
  return { data, width, height }
}
