import { MathUtils, Vector3 } from 'three'

const MINUTE = 60_000
const DAY = 1440 // minutes
const WIB = 7 * 60 // minutes ahead of UTC
const BANDUNG = { north: -6.92, east: 107.61 }
const rad = Math.PI / 180
const wrap = (minutes: number) => ((minutes % DAY) + DAY) % DAY

export type Phase = 'Dawn' | 'Morning' | 'Day' | 'Evening' | 'Dusk' | 'Night'

/** How high the sun stands over Bandung, in degrees, at a minute of today. */
function sunAt(minute: number, today: number) {
  const year = ((today % 365.2422) / 365.2422) * 2 * Math.PI // 1970 began on the first of January as well
  const tilt = 0.006918 - 0.399912 * Math.cos(year) + 0.070257 * Math.sin(year) - 0.006758 * Math.cos(2 * year) + 0.000907 * Math.sin(2 * year)
  const early = 229.18 * (0.000075 + 0.001868 * Math.cos(year) - 0.032077 * Math.sin(year) - 0.014615 * Math.cos(2 * year) - 0.040849 * Math.sin(2 * year))
  const noon = 720 - early - 4 * (BANDUNG.east - WIB / 4)
  const turn = ((minute - noon) / 4) * rad
  const north = BANDUNG.north * rad
  return { height: Math.asin(Math.sin(north) * Math.sin(tilt) + Math.cos(north) * Math.cos(tilt) * Math.cos(turn)) / rad, morning: wrap(minute) < noon }
}

/**
 * What time it is in the room: the real time in Bandung, until someone turns the hands of the clock.
 * Then it goes on from there.
 */
class RoomTime {
  /** Minutes away from the real time. */
  private shift = 0
  private trip?: { from: number; to: number; start: number; long: number }
  private watchers = new Set<() => void>()
  private real = () => Date.now() / MINUTE + WIB
  private today = () => Math.floor(this.real() / DAY)

  /** Minutes since midnight, with fractions. */
  get minutes() {
    return wrap(this.real() + this.shift)
  }
  get shifted() {
    return Math.abs(this.shift) > 0.5
  }
  get sun() {
    return sunAt(this.minutes, this.today())
  }
  get phase(): Phase {
    return this.phaseAt(this.minutes)
  }
  /** Whether it is light outside. */
  get light() {
    return this.sun.height > -1
  }
  /** As 06:15. */
  get text() {
    const all = Math.floor(this.minutes)
    return `${String(Math.floor(all / 60)).padStart(2, '0')}:${String(all % 60).padStart(2, '0')}`
  }

  private phaseAt(minute: number): Phase {
    const { height, morning } = sunAt(minute, this.today())
    if (height < -11) return 'Night'
    if (height < -0.8) return morning ? 'Dawn' : 'Dusk'
    return minute < 10 * 60 ? 'Morning' : minute < 15.5 * 60 ? 'Day' : 'Evening'
  }

  /** The part of the day that comes next, and a good minute of it. */
  get next(): { phase: Phase; minute: number } {
    const find = (height: number, morning: boolean) => {
      for (let m = 0; m < DAY; m += 2) {
        const sun = sunAt(m, this.today())
        if (sun.morning === morning && (morning ? sun.height > height : sun.height < height)) return m
      }
      return 720
    }
    const stops: [Phase, number][] = [['Dawn', find(-3, true)], ['Morning', find(29, true)], ['Day', 12.5 * 60], ['Evening', find(14, false)], ['Dusk', find(-3.5, false)], ['Night', 20.5 * 60]]
    const at = stops.findIndex(([phase]) => phase === this.phase)
    const [phase, minute] = stops[(at + 1) % stops.length]
    return { phase, minute }
  }

  watch = (change: () => void) => {
    this.watchers.add(change)
    return () => void this.watchers.delete(change)
  }
  private tell() {
    for (const change of this.watchers) change()
  }

  /** Turn the hands. */
  turn(minutes: number) {
    this.trip = undefined
    this.shift += minutes
    this.tell()
  }
  /** Let time run ahead to a minute of the day. */
  travel(minute: number) {
    this.go(this.shift + wrap(minute - this.minutes), 2600)
  }
  /** The real time again, by the shortest way. */
  back() {
    this.shift = wrap(this.shift + DAY / 2) - DAY / 2
    this.go(0, 900 + 1500 * Math.min(1, Math.abs(this.shift) / 360))
  }
  private go(to: number, long: number) {
    this.trip = { from: this.shift, to, start: performance.now(), long }
    this.tell()
  }

  /** Once per picture. Says whether time is running ahead. */
  step() {
    if (!this.trip) return false
    const { from, to, start, long } = this.trip
    const part = Math.min(1, (performance.now() - start) / long)
    this.shift = MathUtils.lerp(from, to, MathUtils.smootherstep(part, 0, 1))
    if (part === 1) this.trip = undefined
    this.tell()
    return true
  }
}
export const roomTime = new RoomTime()

// --- The light of the hour ---
/**
 * By the height of the sun: the light of the sky at the window; for the view outside the top of the sky, the horizon and
 * the ground; and how much of its night is left. The window looks to the east.
 */
type Hour = [height: number, sky: number[], top: number[], horizon: number[], ground: number[], night: number]
const RISING: Hour[] = [
  [-13, [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], 1],
  [-9, [0.02, 0.032, 0.075], [0.02, 0.03, 0.08], [0.2, 0.13, 0.16], [0.01, 0.012, 0.02], 0.95],
  [-5, [0.1, 0.105, 0.19], [0.1, 0.12, 0.23], [0.72, 0.4, 0.3], [0.05, 0.05, 0.08], 0.75],
  [-1, [0.32, 0.25, 0.29], [0.34, 0.35, 0.48], [1.12, 0.64, 0.38], [0.2, 0.17, 0.18], 0.25],
  [4, [0.72, 0.5, 0.36], [0.74, 0.72, 0.74], [1.18, 0.88, 0.62], [0.55, 0.46, 0.38], 0],
  [12, [1.04, 0.86, 0.66], [0.94, 0.94, 0.92], [1.08, 1, 0.88], [0.86, 0.79, 0.68], 0],
  [28, [1.28, 1.19, 1.06], [1, 1, 1], [1, 1, 1], [1, 1, 0.97], 0],
  [55, [1.42, 1.37, 1.3], [1, 1, 1], [1, 1, 1], [1.04, 1.04, 1], 0],
]
const SETTING: Hour[] = [
  [-13, [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], 1],
  [-9, [0.025, 0.03, 0.075], [0.025, 0.03, 0.08], [0.1, 0.09, 0.15], [0.012, 0.012, 0.022], 1],
  [-5, [0.1, 0.095, 0.185], [0.1, 0.11, 0.22], [0.36, 0.27, 0.36], [0.05, 0.045, 0.075], 0.85],
  [-1, [0.36, 0.225, 0.26], [0.34, 0.33, 0.46], [0.84, 0.57, 0.58], [0.2, 0.155, 0.16], 0.35],
  [4, [0.72, 0.47, 0.34], [0.68, 0.66, 0.72], [1.08, 0.8, 0.7], [0.66, 0.5, 0.36], 0],
  [14, [1.04, 0.8, 0.56], [0.88, 0.89, 0.9], [1.02, 0.95, 0.86], [1, 0.85, 0.64], 0],
  [32, [1.24, 1.08, 0.88], [0.98, 0.99, 1], [1, 1, 0.98], [1.06, 1, 0.88], 0],
  [55, [1.42, 1.37, 1.3], [1, 1, 1], [1, 1, 1], [1.04, 1.04, 1], 0],
]
/** The colour of the sun itself. */
const SUN: [number, number[]][] = [[-0.6, [0, 0, 0]], [1.5, [0.36, 0.13, 0.035]], [5, [0.72, 0.36, 0.13]], [12, [0.95, 0.65, 0.35]], [25, [1, 0.82, 0.58]], [45, [1, 0.9, 0.74]]]

function between<T extends { 0: number }>(keys: T[], height: number): [T, T, number] {
  const i = Math.max(1, keys.findIndex((key) => key[0] >= height))
  const [a, b] = height >= keys.at(-1)![0] ? [keys.at(-1)!, keys.at(-1)!] : [keys[i - 1], keys[i]]
  return [a, b, a === b ? 0 : MathUtils.clamp((height - a[0]) / (b[0] - a[0]), 0, 1)]
}
const blend = (into: Vector3, a: number[], b: number[], t: number) => into.set(MathUtils.lerp(a[0], b[0], t), MathUtils.lerp(a[1], b[1], t), MathUtils.lerp(a[2], b[2], t))

/** Everything about the light that the hour decides. */
export class HourLight {
  sky = new Vector3()
  sun = new Vector3()
  top = new Vector3()
  horizon = new Vector3()
  ground = new Vector3()
  /** Of the view outside. */
  night = 1
  /** The lights in the room, apart from the desk lamp. */
  indoors = 1
  /** The way to the sun, in the room. */
  way = new Vector3()
  /** How much of what was baked for a low and for a high sun. */
  low = 0
  high = 0

  /** `sun`: from scene.json, with heights in degrees and the way its light goes. */
  set({ height, morning }: { height: number; morning: boolean }, sun: { way: number; low: number; high: number }) {
    const [a, b, t] = between(morning ? RISING : SETTING, height)
    blend(this.sky, a[1], b[1], t)
    blend(this.top, a[2], b[2], t)
    blend(this.horizon, a[3], b[3], t)
    blend(this.ground, a[4], b[4], t)
    this.night = MathUtils.lerp(a[5], b[5], t)
    this.indoors = 1 - MathUtils.smoothstep(height, -1.5, 9)
    const [c, d, u] = between(SUN, height)
    blend(this.sun, c[1], d[1], u)
    // In the afternoon it is behind the house.
    if (!morning) this.sun.set(0, 0, 0)
    const h = height * rad
    this.way.set(-Math.cos(h) * Math.cos(sun.way), Math.sin(h), Math.cos(h) * Math.sin(sun.way))
    // A high sun hardly comes in through the depth of the wall.
    const comesIn = (degrees: number) => Math.max(0, Math.cos(degrees * rad) * (1.3 - 0.2 * Math.tan(degrees * rad)))
    const up = MathUtils.smoothstep(height, sun.low, sun.high)
    const past = height > sun.high ? comesIn(Math.min(height, 88)) / comesIn(sun.high) : 1
    this.low = (1 - up) * past
    this.high = up * past
    return this
  }
}
