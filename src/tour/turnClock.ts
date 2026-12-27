import type { Vector3 } from 'three'
import { type Point, toThree } from '../camera/views'
import { roomTime } from '../roomTime'

const WHOLE = 2 * Math.PI
const apart = (a: number, b: number) => ((((a - b) % WHOLE) + 1.5 * WHOLE) % WHOLE) - WHOLE / 2

/** A hand of the clock that is dragged takes time with it. Starts at `point`, and is then told where the pointer goes. */
export function turnClock(clock: Point, point: Vector3) {
  const [x, y] = toThree(clock)
  const from = (p: Vector3) => Math.atan2(p.x - x, p.y - y) // from twelve, with the clock
  let old = from(point)
  const { minutes } = roomTime
  const [hours, minute] = [720, 60].map((round) => Math.abs(apart(old, (minutes / round) * WHOLE)))
  const round = minute + (Math.hypot(point.x - x, point.y - y) > 0.09 ? 0 : 0.35) < hours ? 60 : 720
  return (p: Vector3 | null) => {
    if (!p || Math.hypot(p.x - x, p.y - y) < 0.012) return // too near the middle to say where it points
    const now = from(p)
    roomTime.turn((apart(now, old) / WHOLE) * round)
    old = now
  }
}
