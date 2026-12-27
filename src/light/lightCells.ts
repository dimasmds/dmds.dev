/** How baked light is packed into pictures. Shared by scripts/pack-light.mjs and unpackLight.ts. */

/** Width and height in pixels of a cell with a brightness of its own. */
export const CELL = 16
/** A cell's brightness is one byte, spread over this range of stops. */
export const STOPS = { from: -12, range: 20 }

const BRIGHTNESS = Float32Array.from({ length: 256 }, (_, b) => STOPS.from + (b / 255) * STOPS.range)

/** The brightness at a pixel, blended between the middles of the cells around it. */
export function scaleAt(cells: Uint8Array, width: number, height: number) {
  const [w, h] = [width / CELL, height / CELL]
  /** For each pixel along one side: the cell before it, the one after, and how far it is between them. */
  const along = (size: number, count: number) => Array.from({ length: size }, (_, i) => {
    const at = Math.min(count - 1, Math.max(0, (i + 0.5) / CELL - 0.5))
    const first = Math.floor(at)
    return { first, second: Math.min(count - 1, first + 1), part: at - first }
  })
  const [across, down] = [along(width, w), along(height, h)]
  return (x: number, y: number) => {
    const u = across[x]
    const v = down[y]
    const top = BRIGHTNESS[cells[v.first * w + u.first]] * (1 - u.part) + BRIGHTNESS[cells[v.first * w + u.second]] * u.part
    const bottom = BRIGHTNESS[cells[v.second * w + u.first]] * (1 - u.part) + BRIGHTNESS[cells[v.second * w + u.second]] * u.part
    return 2 ** (top * (1 - v.part) + bottom * v.part)
  }
}
