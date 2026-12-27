import { type Point, toThree, type ViewSpec } from './views'

/** True while the camera is on its way: no other heavy work then, and no steering. */
export const flight = { active: false }

/** Where the camera is and looks: position, turn, tilt, log of the distance looked at, and lens. */
type Pose = number[]
export const LOOK = { x: 0, y: 1, z: 2, turn: 3, tilt: 4, far: 5, fov: 6 } as const

const poseOf = (from: Point, to: Point, fov: number): Pose => {
  const [x, y, z] = from.map((n, i) => to[i] - n)
  const away = Math.hypot(x, y, z)
  return [...from, Math.atan2(x, -z), Math.asin(y / away), Math.log(away), fov]
}
export const poseFor = ({ from, to, fov }: ViewSpec) => poseOf(toThree(from), toThree(to), fov)

/** The point that is looked at. */
export const targetOf = (p: Pose): Point => {
  const away = Math.exp(p[LOOK.far])
  const flat = Math.cos(p[LOOK.tilt]) * away
  return [p[0] + Math.sin(p[LOOK.turn]) * flat, p[1] + Math.sin(p[LOOK.tilt]) * away, p[2] - Math.cos(p[LOOK.turn]) * flat]
}
export const poseAt = poseOf

const BACK = 1.17 // times as far away as where the tour begins
/** The first move: a little closer, already going when the room comes into sight. */
export function firstMove(goal: Pose) {
  const start = [...goal]
  start[LOOK.far] += Math.log(BACK)
  targetOf(goal).forEach((n, i) => (start[i] = n + (goal[i] - n) * BACK))
  const speed = goal.map((n, i) => (2 * (n - start[i])) / FIRST) // from here on it only slows down
  return new Flight(start, goal, { now: () => ({ pose: start, speed }) }, FIRST)
}
const FIRST = 2.2 // seconds

type Motion = { pose: Pose; speed: Pose }
type Moving = { now(): Motion }

const calm = matchMedia('(prefers-reduced-motion: reduce)')

/**
 * One smooth move from pose to pose: it speeds up and slows down gently, and when the goal changes
 * on the way it carries its speed over instead of stopping first.
 */
export class Flight {
  private from: Pose
  private to: Pose
  private speed: Pose
  private time = 0
  private readonly length: number

  constructor(from: Pose, to: Pose, before?: Moving, seconds?: number) {
    const turn = to[LOOK.turn] - from[LOOK.turn]
    this.from = from
    this.to = [...to]
    this.to[LOOK.turn] -= Math.round(turn / (2 * Math.PI)) * 2 * Math.PI // the short way round
    this.speed = before?.now().speed ?? from.map(() => 0)
    const travel = Math.hypot(...[0, 1, 2].map((i) => to[i] - from[i]))
    const around = Math.hypot(this.to[LOOK.turn] - from[LOOK.turn], to[LOOK.tilt] - from[LOOK.tilt])
    this.length = calm.matches ? 0.01 : (seconds ?? Math.min(1.9, 0.6 + 0.28 * travel + 0.26 * around))
  }

  /** The smoothest curve there is from one position and speed to standing still somewhere else. */
  now(): Motion {
    const T = this.length
    const s = Math.min(1, this.time / T)
    const pose: Pose = []
    const speed: Pose = []
    this.from.forEach((x, i) => {
      const d = this.to[i] - x
      const v = this.speed[i] * T
      const [a, b, c] = [10 * d - 6 * v, -15 * d + 8 * v, 6 * d - 3 * v]
      pose.push(x + v * s + a * s ** 3 + b * s ** 4 + c * s ** 5)
      speed.push((v + 3 * a * s ** 2 + 4 * b * s ** 3 + 5 * c * s ** 4) / T)
    })
    return { pose, speed }
  }

  step(seconds: number) {
    this.time += seconds
    return { pose: this.now().pose, done: this.time >= this.length }
  }
}
