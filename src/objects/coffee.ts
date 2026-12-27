import { BufferAttribute, BufferGeometry, type Group, LatheGeometry, MathUtils, Quaternion, Vector2, Vector3 } from 'three'
import type { Item } from '../things'

/** The coffee as the shaders see it, all measured from the middle of the cup. */
export type CoffeeUniforms = {
  /** Height of the surface at rest. */
  uLevel: { value: number }
  /** How much it rises per metre, along x and z. */
  uTilt: { value: Vector2 }
  /** Two waves across the cup and one from its middle to its wall, in metres. */
  uWave: { value: Vector3 }
  /** Height and radius along the inside of the cup, from the bottom up. */
  uWall: { value: Vector2[] }
}

const GRAVITY = 9.81
const SWING = 15 // radians per second. A real cup this small swings at 20, too quick to enjoy
const RIPPLE = 27
const FADE = 0.085 // of a swing, per radian. 1 would stop it at once
const LEVER = 0.13 // metres. The hand turns the cup from below it, so that turning moves the coffee too
const UP = new Vector3(0, 1, 0)

/** Swings like a pendulum when its cup moves. */
export class Coffee {
  /** How many times someone drank from it, on its way to the next. */
  drunk = 0
  readonly uniforms: CoffeeUniforms
  private levels: number[]
  /** Which way the surface faces, in the room, and how fast that changes. */
  private faces = UP.clone()
  private speed = new Vector3()
  private wave = new Vector3()
  private waveSpeed = new Vector3()
  /** Of the cup. */
  private was: Vector3 | null = null
  private moved = new Vector3()
  private push = new Vector3()

  constructor({ levels, wall }: Item, private calm: boolean) {
    this.levels = levels!
    this.uniforms = { uLevel: { value: levels![0] }, uTilt: { value: new Vector2() }, uWave: { value: new Vector3() }, uWall: { value: wall!.map(([h, r]) => new Vector2(h, r)) } }
  }

  /** One frame further. True while it has not come to rest. */
  step(seconds: number, cup: Group) {
    const { uLevel, uTilt, uWave } = this.uniforms
    const i = Math.min(this.levels.length - 2, Math.floor(this.drunk))
    uLevel.value = MathUtils.lerp(this.levels[i], this.levels[i + 1], this.drunk - i)

    // What the cup does to the coffee.
    const hand = new Vector3(0, LEVER, 0).applyQuaternion(cup.quaternion).add(cup.position)
    const moved = this.was && seconds > 0 ? hand.clone().sub(this.was).divideScalar(seconds) : new Vector3()
    const push = moved.clone().sub(this.moved).divideScalar(Math.max(seconds, 1 / 120)).clampLength(0, 9)
    if (this.calm) push.set(0, 0, 0)
    this.push.lerp(push, 0.6)
    this.was = hand
    this.moved = moved

    const goal = new Vector3(0, GRAVITY, 0).add(this.push)
    goal.y = Math.max(goal.y, 0.45 * GRAVITY)
    goal.normalize()
    const fade = this.calm ? 1 : FADE
    const kick = new Vector3(this.push.x, this.push.z, this.push.y).multiplyScalar(0.0014)
    for (let left = seconds; left > 0; left -= 1 / 240) {
      const dt = Math.min(left, 1 / 240)
      this.speed.addScaledVector(goal.clone().sub(this.faces), SWING * SWING * dt).multiplyScalar(Math.exp(-2 * fade * SWING * dt))
      this.faces.addScaledVector(this.speed, dt).normalize()
      this.waveSpeed.addScaledVector(kick.clone().sub(this.wave), RIPPLE * RIPPLE * dt).multiplyScalar(Math.exp(-2 * fade * RIPPLE * dt))
      this.wave.addScaledVector(this.waveSpeed, dt)
    }
    const calm = this.push.length() < 0.02 && this.speed.length() < 0.004 && this.faces.distanceTo(UP) < 0.0015 && this.wave.length() < 0.00002 && this.waveSpeed.length() < 0.0005
    if (calm) {
      this.faces.copy(UP)
      for (const v of [this.speed, this.wave, this.waveSpeed, this.push]) v.set(0, 0, 0)
    }

    const facing = this.faces.clone().applyQuaternion(new Quaternion().copy(cup.quaternion).invert())
    uTilt.value.set(-facing.x, -facing.z).divideScalar(Math.max(facing.y, 0.3)).clampLength(0, 2.4)
    uWave.value.copy(this.wave).clampLength(0, 0.006)
    return !calm
  }
}

/** The surface: a disc of radius 1 that its shader fits into the cup, with a short rim (y = 1) down the wall. */
export function surfaceOf(map: BufferAttribute) {
  const [rings, steps] = [12, 72]
  const [points, prints, faces]: [number[], number[], number[]] = [[], [], []]
  for (let ring = 0; ring <= rings + 2; ring++) {
    const r = Math.min(1, ring / rings)
    for (let s = 0; s <= steps; s++) {
      const a = (s / steps) * Math.PI * 2
      points.push(r * Math.cos(a), ring <= rings ? 0 : ring === rings + 1 ? 0.0001 : 1, r * Math.sin(a))
      const at = 0.97 * r
      prints.push(map.getX(0) + at * (Math.cos(a) * map.getX(1) + Math.sin(a) * map.getX(2)), map.getY(0) + at * (Math.cos(a) * map.getY(1) + Math.sin(a) * map.getY(2)))
      const i = ring * (steps + 1) + s
      if (s < steps && ring < rings + 2 && ring !== rings) faces.push(i, i + 1, i + steps + 1, i + 1, i + steps + 2, i + steps + 1)
    }
  }
  const disc = new BufferGeometry()
  disc.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
  disc.setAttribute('normal', new BufferAttribute(new Float32Array(points.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3))
  disc.setAttribute('uv1', new BufferAttribute(new Float32Array(prints), 2))
  disc.setIndex(faces)
  return disc
}

/** The inside of the cup above the coffee, for when it swings that high. */
export function wallAbove(wall: [number, number][], level: number, map: BufferAttribute) {
  const from = level - 0.002 // a little below, so that no gap shows
  const i = wall.findIndex(([h]) => h > from)
  const [[h0, r0], [h1, r1]] = [wall[i - 1], wall[i]]
  const profile = [[from, r0 + ((r1 - r0) * (from - h0)) / (h1 - h0)], ...wall.slice(i)]
  const shape = new LatheGeometry(profile.map(([h, r]) => new Vector2(r, h)), 96)
  const count = shape.getAttribute('position').count
  shape.setAttribute('uv1', new BufferAttribute(new Float32Array(Array.from({ length: count }, () => [map.getX(0), map.getY(0)]).flat()), 2))
  return shape
}

/** Shared by the surface and what is below it. `p` is a place across the cup, from -1 to 1. */
export const COFFEE = /* glsl */ `
uniform float uLevel;
uniform vec2 uTilt;
uniform vec3 uWave;
float wavesAt(vec2 p) { return uWave.x * (p.x * p.x - p.y * p.y) + uWave.y * 2.0 * p.x * p.y + uWave.z * (1.0 - 2.0 * dot(p, p)); }
`
export const SURFACE = /* glsl */ `
uniform vec2 uWall[WALL];
float wallAt(float high) {
  for (int i = 1; i < WALL; i++) if (high < uWall[i].x) return mix(uWall[i - 1].y, uWall[i].y, clamp((high - uWall[i - 1].x) / (uWall[i].x - uWall[i - 1].x), 0.0, 1.0));
  return uWall[WALL - 1].y;
}
`
