/** Metres, in Blender axes (x right, y towards the desk wall, z up). */
export type Point = [number, number, number]

export type ViewSpec = {
  from: Point
  to: Point
  /** Where to look on a tall screen, if not the same. */
  tall?: Point
  fov: number
  /** How far you can look around, left and right, before a wall is in the way. */
  turn: [number, number]
  /** Only come closer or move along, as when reading. */
  still?: boolean
}

export const toThree = ([x, y, z]: Point): Point => [x, z, -y]

type Screen = { width: number; height: number }
const degrees = Math.PI / 180

/** How far away something has to be to fit `width` metres across the screen. */
const distanceFor = (width: number, fov: number, { width: w, height: h }: Screen) => width / ((2 * Math.tan((fov * degrees) / 2) * w) / h)

/** Tall screens cut the sides off, so step back and widen the lens a little; further if `width` metres have to fit. */
export function fitScreen(spec: ViewSpec, room: Point, screen: Screen, width = 0): ViewSpec {
  if (screen.width >= screen.height) return spec
  const to = spec.tall ?? spec.to
  const fov = spec.fov * (width ? 1.35 : 1.16)
  const back = Math.max(1.5, distanceFor(width, fov, screen) / Math.hypot(...spec.from.map((n, i) => n - to[i])))
  const reach = [room[0] / 2 - 0.15, room[1] / 2 - 0.15, room[2] - 0.4] // stay inside the walls
  const from = spec.from.map((n, i) => Math.max(-reach[i], Math.min(reach[i], to[i] + (n - to[i]) * back))) as Point
  return { ...spec, from, to, fov }
}

/** The glass of a screen: its middle, the way it faces, and its width and height. */
export type Glass = { middle: Point; front: Point; size: [number, number] }

/** Straight in front of a screen, so that it fills the picture. */
export function atTheScreen({ middle, front, size }: Glass, screen: Screen): ViewSpec {
  const fov = screen.width < screen.height ? 58 : 34
  const away = Math.max(distanceFor(size[0], fov, screen), size[1] / (2 * Math.tan((fov * degrees) / 2))) / 0.94
  const side = Math.atan2(front[0], -front[1])
  return { from: middle.map((n, i) => n + front[i] * away) as Point, to: middle, fov, turn: [side, side], still: true }
}

/** Size of a page of the music book, in metres. */
export const PAGE = { width: 0.212, height: 0.297 }

type Edges = { top: number; bottom: number; sides: number }

/** Looking along one direction, move until all points are on screen, clear of the `edges` (in pixels). */
function fitPoints(points: Point[], back: Point, fov: number, screen: Screen, edges: Edges) {
  const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const flat = Math.hypot(back[0], back[1])
  const right: Point = [-back[1] / flat, back[0] / flat, 0]
  const up: Point = [-back[2] * right[1], back[2] * right[0], flat]
  const scale = screen.height / (2 * Math.tan((fov * degrees) / 2)) // pixels for one metre, one metre away
  const [wide, high] = [screen.width - 2 * edges.sides, screen.height - edges.top - edges.bottom]
  let to = points[0]
  let away = 1
  // Things change size as the camera moves, so close in on the answer.
  for (let i = 0; i < 40; i++) {
    const seen = points.map((p) => {
      const d = p.map((n, k) => n - to[k]) as Point
      const size = scale / Math.max(0.05, away - dot(d, back))
      return [dot(d, right) * size, dot(d, up) * size]
    })
    const [x0, x1, y0, y1] = [0, 1].flatMap((k) => [Math.min(...seen.map((s) => s[k])), Math.max(...seen.map((s) => s[k]))])
    const x = (x0 + x1) / 2
    const y = (y0 + y1) / 2 - (edges.bottom - edges.top) / 2
    const metre = away / scale
    to = to.map((n, k) => n + (right[k] * x + up[k] * y) * metre) as Point
    away *= Math.max((x1 - x0) / wide, (y1 - y0) / high)
  }
  return { to, from: to.map((n, k) => n + back[k] * away) as Point }
}

type Music = { middle: Point; front: Point; up: Point }

/** In front of the open music book: all of it with the keys below, or one page (-1 left, 1 right) up close. */
export function atTheBook({ middle, front, up }: Music, keys: KeysPlace, side: number, screen: Screen): ViewSpec {
  const fov = 36
  const steep = 21 * degrees // the book itself leans back by 17
  const { width: w, height: h } = PAGE
  /** `x` to the reader's right, `y` up the page, `z` towards the reader. */
  const on = (x: number, y: number, z = 0) => middle.map((n, k) => n + (k === 0 ? -x : 0) + up[k] * y + front[k] * z) as Point
  const narrow = screen.width < screen.height
  const [left, right] = side ? [side < 0 ? -w : 0, side < 0 ? 0 : w] : [-w, w]
  const points = [0, h].flatMap((y) => [on(left, y), on(right, y)])
  if (!side) points.push(on(0, h, w * 0.6), [middle[0], keys.middle[1] + 0.085, keys.middle[2] - 0.02]) // room to turn a page, and the keys
  const edges = { top: narrow ? 76 : side ? 16 : 24, bottom: narrow ? 40 : 28, sides: Math.max(14, screen.width * (narrow ? 0.045 : 0.08)) }
  const { from, to } = fitPoints(points, [0, Math.cos(steep), Math.sin(steep)], fov, screen, edges)
  return { from, to, fov, turn: [Math.PI, Math.PI], still: true }
}

/** Hands on the keyboard: all of it between the four `corners`, with some of the desk's front below for the words. */
export function atTheKeyboard(corners: Point[], screen: Screen): ViewSpec {
  const tall = screen.width < screen.height
  const fov = tall ? 40 : 34
  const steep = (tall ? 52 : 41) * degrees
  const front = corners.map(([x, y]) => [x, y - 0.03, 0.655] as Point).slice(0, 3)
  const { from, to } = fitPoints([...corners, ...(tall ? [] : front)], [0, -Math.cos(steep), Math.sin(steep)], fov, screen, { top: tall ? screen.height * 0.24 : 60, bottom: 24, sides: Math.max(12, screen.width * (tall ? 0.03 : 0.1)) })
  return { from, to, fov, turn: [-0.6, 0.6] }
}

/** Where the keys are: middle of their top, and the width of all 88. */
export type KeysPlace = { middle: Point; width: number }
export const WHITE_KEYS = 52

/** How many white keys fit on the screen when each is wide enough to hit. */
export function keysAcross(screen: Screen, touch: boolean) {
  return Math.min(WHITE_KEYS + 2, Math.max(8, Math.floor(screen.width / (touch ? 36 : 25))))
}

/** Sitting at the piano. `centre` is the white key in the middle, counted from 0. */
export function atTheKeys({ middle, width }: KeysPlace, across: number, centre: number, screen: Screen): ViewSpec {
  const tall = screen.width < screen.height
  const fov = tall ? 52 : 42
  const each = width / WHITE_KEYS
  const away = distanceFor(across * each, fov, screen)
  const steep = (tall ? 58 : 47) * degrees
  // From the player's seat the low notes are on the left, which is +x in the room.
  const x = middle[0] + width / 2 - (centre + 0.5) * each
  const to: Point = [x, middle[1] - (tall ? 0.03 : 0.045), middle[2]]
  return { from: [x, to[1] + away * Math.cos(steep), to[2] + away * Math.sin(steep)], to, fov, turn: [Math.PI - 0.35, Math.PI + 0.35] }
}

/** Something in the visitor's hand: how far away it is, how far it is moved aside to leave room for its story, and its size, in parts of the screen. */
export function inTheHand([width, height]: [number, number], fov: number, aspect: number) {
  const high = 2 * Math.tan((fov * degrees) / 2) // of the view, one metre away
  const beside = aspect > 1.15
  const away = Math.max(height / ((beside ? 0.5 : 0.44) * high), width / ((beside ? 0.36 : 0.62) * high * aspect))
  return { high, away, beside, aside: beside ? -0.14 : 0, above: beside ? 0 : 0.06, wide: width / (away * high * aspect), tall: height / (away * high) }
}
