import { BufferAttribute, BufferGeometry, type Group, MathUtils, Matrix3, Matrix4, type Mesh, type Ray, Vector3 } from 'three'

/**
 * The lanyard on the rack: a chain of weights that hangs from the bar. It swings when the pointer brushes past, can be
 * pulled aside and let go, and gravity brings it back. Its shape follows the chain, so that the strap bends.
 */

// Down from the bar, in metres, as in blender/lanyard.py.
const RIVET = 0.3 // the strap ends here, then comes the buckle
const RING = 0.3945 // where the card hangs from the buckle
const LINKS = 8 // of the strap
const FOOT = 0.545
const DEPTHS = [...Array.from({ length: LINKS + 1 }, (_, i) => (i * RIVET) / LINKS), RING, FOOT]
const LAST = DEPTHS.length - 1
/** One divided by the weight of each: the bar does not move, the buckle and the card are heavier than the strap. */
const LIGHT = DEPTHS.map((_, i) => (i === 0 ? 0 : i <= LINKS ? 1 : i === LAST ? 0.22 : 0.4))

const GRAVITY = 9.81
const STEP = 1 / 240
const TWIST = 3.1 // how quickly the strap turns the card back, in radians a second
/** How far the foot can go: to the lamp, and to the wall behind. Half a card is taken off. */
const RIGHT = 0.1
const BEHIND = 0.045
const FASTEST = 0.8 // metres a second, however quick the mouse
const HALF = { strap: 0.01, card: 0.032 }

type Part = { position: BufferAttribute; normal: BufferAttribute; still: Float32Array; stillNormal: Float32Array; links: Int8Array; curve: Float32Array; geometry: BufferGeometry }

const down = new Vector3(0, -1, 0)
const a = new Vector3()
const b = new Vector3()
const c = new Vector3()

export class Lanyard {
  /** From the bar, at rest and now. */
  private readonly at = DEPTHS.map((d) => new Vector3(0, -d, 0))
  private readonly before = this.at.map((p) => p.clone())
  private readonly speed = DEPTHS.map(() => new Vector3())
  /** The same with every link at its exact length, and which way things face there. */
  private readonly shown = this.at.map((p) => p.clone())
  private readonly ways = DEPTHS.map(() => ({ along: down.clone(), across: new Vector3(1, 0, 0), front: new Vector3(0, 0, 1) }))
  /** Of each link: its place, along, across and front, one after the other. */
  private readonly frames = new Float64Array(12 * DEPTHS.length)
  private twist = 0
  private spin = 0
  private spare = 0
  private moving = false
  private wasOut = false
  /** Its shape changed for this picture. */
  bent = false
  private pull: { depth: number; to: Vector3; off: Vector3 } | null = null
  private readonly parts: Part[] = []
  /** The bar, inside the group, and in the room while it hangs there. */
  private readonly bar = new Vector3()
  readonly place = new Vector3()

  constructor(group: Group, private readonly calm: boolean) {
    const top = new Vector3(0, -Infinity, 0)
    for (const mesh of group.children as Mesh[]) {
      const part = ownShape(mesh)
      this.parts.push(part)
      for (let i = 0; i < part.still.length; i += 3) if (part.still[i + 1] > top.y) top.fromArray(part.still, i)
      if ((mesh.material as { name: string }).name !== 'lanyard_print') continue
      // The strap lies over the bar: the middle of its highest edge.
      const edge = [Infinity, -Infinity, Infinity, -Infinity]
      for (let i = 0; i < part.still.length; i += 3) {
        const [x, y, z] = part.still.subarray(i, i + 3)
        if (y > top.y - 0.0006) edge.splice(0, 4, Math.min(edge[0], x), Math.max(edge[1], x), Math.min(edge[2], z), Math.max(edge[3], z))
      }
      this.bar.set((edge[0] + edge[1]) / 2, top.y - 0.0045, (edge[2] + edge[3]) / 2)
    }
    this.place.copy(group.position).add(this.bar)
    for (const part of this.parts) this.measure(part)
  }

  /** Where a line of sight crosses the lanyard as it hangs now: how far down, how far from its middle, and the point. */
  private under(ray: Ray, reach = 0) {
    if (Math.abs(ray.direction.z) < 0.05) return null
    for (let i = 1; i <= LAST; i++) {
      const from = a.copy(this.shown[i - 1]).add(this.place)
      const to = b.copy(this.shown[i]).add(this.place)
      const far = ((from.z + to.z) / 2 - ray.origin.z) / ray.direction.z
      if (far <= 0) return null
      ray.at(far, c)
      const part = MathUtils.clamp((c.y - from.y) / (to.y - from.y || -1), 0, 1)
      if (Math.abs(from.y + (to.y - from.y) * part - c.y) > (i === LAST ? 0.005 : 0.0005)) continue
      const aside = c.x - (from.x + (to.x - from.x) * part)
      const depth = MathUtils.lerp(DEPTHS[i - 1], DEPTHS[i], part)
      return { depth, aside, far, point: c, on: Math.abs(aside) < (i === LAST ? HALF.card : HALF.strap) + reach }
    }
    return null
  }

  private lastX: { aside: number; time: number; x: number; y: number } | null = null
  /** The mouse moves over it, or past it in one go. `seen` says whether nothing stands in front, that far away. */
  brush(ray: Ray, time: number, seen: (far: number) => boolean) {
    if (this.calm || this.wasOut || this.pull) return false
    const now = this.under(ray)
    const old = this.lastX
    if (!now) {
      this.lastX = null
      return false
    }
    const { x, y } = now.point
    this.lastX = { aside: now.aside, time, x, y }
    if (!old || time - old.time > 120 || time <= old.time) return false
    const crossed = Math.sign(old.aside) !== Math.sign(now.aside)
    if (!(now.on || crossed) || !seen(now.far)) return false
    const gone = (time - old.time) / 1000
    const [vx, vy] = [(x - old.x) / gone, (y - old.y) / gone]
    const fast = Math.hypot(vx, vy)
    if (fast < 0.01) return false
    const most = Math.min(fast, FASTEST) / fast
    // A hand takes along what it touches for as long as it does: a stroke right across it counts in full.
    this.push(now.depth, vx * most, Math.abs(vx) * most, now.on ? now.aside : 0, crossed && !now.on ? 0.55 : 1 - Math.exp(-gone * 22))
    return true
  }

  /** Takes it along at this depth: sideways, and a little towards the wall. */
  private push(depth: number, sideways: number, inwards: number, aside: number, share: number) {
    for (let i = 1; i <= LAST; i++) {
      const near = Math.exp(-(((DEPTHS[i] - depth) / 0.07) ** 2))
      const part = share * Math.max(near, 0.45 * (DEPTHS[i] / FOOT))
      this.speed[i].x += (sideways - this.speed[i].x) * part
      this.speed[i].z -= inwards * 0.28 * part
    }
    // Beside its middle, or by rubbing along its front, that also turns it.
    this.spin += share * MathUtils.clamp(inwards * aside * 150 + sideways * 1.6, -5, 5)
    this.moving = true
  }

  /** A breath of air, as when someone comes near. */
  stir(strength = 1) {
    if (this.calm || this.wasOut || this.moving) return
    this.push(FOOT, 0.11 * strength, 0.1 * strength, 0.004, 1)
  }

  /** A finger takes hold of it at this point of the room. Returns what follows the finger, and lets go at null. */
  grab(point: Vector3) {
    if (this.calm || this.wasOut) return null
    const depth = MathUtils.clamp(this.place.y - point.y, 0.1, FOOT)
    const held = { depth, to: this.along(depth, new Vector3()), off: new Vector3() }
    held.off.copy(point).sub(this.place).sub(held.to)
    let oldX = point.x
    return (to: Vector3 | null) => {
      if (!to) {
        this.pull = null
        return
      }
      this.pull = held
      this.moving = true
      held.to.copy(to).sub(this.place).sub(held.off)
      this.spin += MathUtils.clamp((to.x - oldX) * (14 + 500 * Math.abs(held.off.x)), -0.8, 0.8)
      oldX = to.x
      // No further than the strap allows, and not into a heap.
      held.to.x = MathUtils.clamp(held.to.x, -0.34, RIGHT * (depth / FOOT))
      held.to.z += 0.02
      held.to.clampLength(depth * 0.86, depth * 0.998)
      if (held.to.y > -0.3 * depth) held.to.y = -0.3 * depth
    }
  }

  /** Where something is that hangs this far down and beside the middle, from the bar and seen from the front. */
  spot(depth: number, aside: number, to: Vector3) {
    if (depth <= 0) return to.set(aside, -depth, 0)
    const i = depth >= FOOT ? LAST : Math.max(1, DEPTHS.findIndex((d) => d >= depth))
    const part = (depth - DEPTHS[i - 1]) / (DEPTHS[i] - DEPTHS[i - 1])
    const { across } = this.ways[i]
    return to.lerpVectors(this.shown[i - 1], this.shown[i], part).addScaledVector(across, aside)
  }

  private along(depth: number, to: Vector3) {
    const i = Math.max(1, DEPTHS.findIndex((d) => d >= depth - 1e-6))
    return to.lerpVectors(this.shown[i - 1], this.shown[i], (depth - DEPTHS[i - 1]) / (DEPTHS[i] - DEPTHS[i - 1]))
  }

  /** `out` as in Loose. Says whether it still moves. */
  moves(seconds: number, out: number) {
    this.bent = false
    return !this.calm && this.step(seconds, out)
  }

  private step(seconds: number, out: number) {
    if (out > 0) {
      // In the hand it lies still.
      this.wasOut = true
      this.pull = null
      if (!this.moving) return false
      const left = Math.exp(-seconds * 9)
      for (const [i, p] of this.at.entries()) {
        p.x *= left
        p.z *= left
        p.y = MathUtils.lerp(-DEPTHS[i], p.y, left)
        this.speed[i].set(0, 0, 0)
      }
      this.twist *= left
      this.spin = 0
      return this.show()
    }
    if (this.wasOut) {
      // Hung back on the bar.
      this.wasOut = false
      this.stir(2)
    }
    if (!this.moving) return false
    this.spare = Math.min(this.spare + seconds, 0.05)
    for (; this.spare >= STEP; this.spare -= STEP) this.fall()
    return this.show()
  }

  private fall() {
    const { at, before, speed, pull } = this
    for (let i = 1; i <= LAST; i++) {
      const v = speed[i]
      v.y -= GRAVITY * STEP
      // The air, and the strap rubbing on the bar, which ends small swings.
      const drag = (i <= LINKS ? 1.5 : 0.55) + 0.9 * Math.exp(-v.length() * 14)
      v.multiplyScalar(Math.exp(-drag * STEP))
      before[i].copy(at[i])
      at[i].addScaledVector(v, STEP)
    }
    for (let round = 0; round < 10; round++) {
      if (pull) {
        const i = Math.max(1, DEPTHS.findIndex((d) => d >= pull.depth - 1e-6))
        const part = (pull.depth - DEPTHS[i - 1]) / (DEPTHS[i] - DEPTHS[i - 1])
        a.lerpVectors(at[i - 1], at[i], part)
        b.copy(pull.to).sub(a).multiplyScalar(0.035 / (part * part + (1 - part) * (1 - part)))
        at[i].addScaledVector(b, part)
        if (i > 1) at[i - 1].addScaledVector(b, 1 - part)
      }
      for (let i = 1; i <= LAST; i++) {
        const long = DEPTHS[i] - DEPTHS[i - 1]
        a.copy(at[i]).sub(at[i - 1])
        const now = a.length()
        a.multiplyScalar((now - long) / now / (LIGHT[i] + LIGHT[i - 1]))
        at[i].addScaledVector(a, -LIGHT[i])
        at[i - 1].addScaledVector(a, LIGHT[i - 1])
      }
    }
    for (let i = 1; i <= LAST; i++) {
      // The wall is hard, and nearer to a card that has turned. The lamp is not to be reached at all.
      const wall = -BEHIND - 0.02 * Math.abs(Math.cos(this.twist))
      if (at[i].z < wall) {
        at[i].z = wall
        before[i].z = wall + (before[i].z - wall) * -0.25
      }
      const past = at[i].x - RIGHT * 0.6 * (DEPTHS[i] / FOOT)
      if (past > 0) at[i].x -= past * 0.03
      speed[i].copy(at[i]).sub(before[i]).divideScalar(STEP).clampLength(0, 4)
    }
    this.spin += (-TWIST * TWIST * this.twist - 0.85 * this.spin) * STEP
    this.twist = MathUtils.clamp(this.twist + this.spin * STEP, -1.3, 1.3)
  }

  /** Bends the lanyard to the chain. Says whether that goes on. */
  private show() {
    this.bent = true
    const { at, shown, ways, speed } = this
    let still = !this.pull && Math.abs(this.twist) < 0.004 && Math.abs(this.spin) < 0.01
    for (let i = 1; i <= LAST; i++) {
      a.copy(at[i]).sub(at[i - 1]).setLength(DEPTHS[i] - DEPTHS[i - 1])
      shown[i].copy(shown[i - 1]).add(a)
      still &&= Math.hypot(shown[i].x, shown[i].z) < 0.0004 && Math.hypot(speed[i].x, speed[i].z) < 0.004
    }
    if (still) {
      for (const [i, d] of DEPTHS.entries()) {
        at[i].set(0, -d, 0)
        shown[i].copy(at[i])
        speed[i].set(0, 0, 0)
      }
      this.twist = this.spin = this.spare = 0
      this.moving = false
    }
    for (let i = 0; i <= LAST; i++) {
      const { along, across, front } = ways[i]
      // The strap runs smoothly over the bar and into the buckle; the buckle and the card stay straight.
      if (i === 0) along.copy(down)
      else if (i < LINKS) along.copy(shown[i + 1]).sub(shown[i - 1]).normalize()
      else along.copy(shown[Math.min(i + 1, LAST)]).sub(shown[Math.min(i, LAST - 1)]).normalize()
      const turn = this.twist * MathUtils.smoothstep(DEPTHS[i], 0, RIVET)
      across.set(Math.cos(turn), 0, -Math.sin(turn))
      across.addScaledVector(along, -across.dot(along)).normalize()
      front.crossVectors(along, across)
      a.copy(shown[i]).add(this.bar).toArray(this.frames, 12 * i)
      along.toArray(this.frames, 12 * i + 3)
      across.toArray(this.frames, 12 * i + 6)
      front.toArray(this.frames, 12 * i + 9)
    }
    for (const part of this.parts) this.bend(part)
    return this.moving
  }

  private bend({ position, normal, still, stillNormal, links, curve, geometry }: Part) {
    const { bar, frames } = this
    const to = position.array as Float32Array
    const facing = normal.array as Float32Array
    const box = geometry.boundingBox!.makeEmpty()
    for (let k = 0, v = 0; k < still.length; k += 3, v++) {
      const link = links[v]
      if (link >= 0) {
        const dx = still[k] - bar.x
        const dz = still[k + 2] - bar.z
        const nx = stillNormal[k]
        const ny = stillNormal[k + 1]
        const nz = stillNormal[k + 2]
        const from = 12 * link
        const next = link < LINKS ? from + 12 : from
        const t = curve[4 * v]
        const h1 = curve[4 * v + 1]
        const g0 = curve[4 * v + 2]
        const g1 = curve[4 * v + 3]
        for (let j = 0; j < 3; j++) {
          const along = frames[from + 3 + j] + (frames[next + 3 + j] - frames[from + 3 + j]) * t
          const across = frames[from + 6 + j] + (frames[next + 6 + j] - frames[from + 6 + j]) * t
          const front = frames[from + 9 + j] + (frames[next + 9 + j] - frames[from + 9 + j]) * t
          const p = frames[from + j]
          to[k + j] = p + (frames[from + 12 + j] - p) * h1 + g0 * frames[from + 3 + j] + g1 * frames[next + 3 + j] + across * dx + front * dz
          facing[k + j] = across * nx - along * ny + front * nz
        }
      }
      const x = to[k]
      const y = to[k + 1]
      const z = to[k + 2]
      if (x < box.min.x) box.min.x = x
      if (x > box.max.x) box.max.x = x
      if (y < box.min.y) box.min.y = y
      if (y > box.max.y) box.max.y = y
      if (z < box.min.z) box.min.z = z
      if (z > box.max.z) box.max.z = z
    }
    position.needsUpdate = true
    normal.needsUpdate = true
    box.getBoundingSphere(geometry.boundingSphere!)
  }

  /** Which link each point hangs from, and where on it: that never changes. */
  private measure({ still, links, curve }: Part) {
    for (let v = 0; v < links.length; v++) {
      const depth = this.bar.y - still[3 * v + 1]
      if (depth <= 0) {
        links[v] = -1 // on the bar
        continue
      }
      const i = depth < RIVET ? Math.min(LINKS - 1, Math.floor((depth / RIVET) * LINKS)) : depth < RING ? LINKS : LAST - 1
      const long = DEPTHS[i + 1] - DEPTHS[i]
      const t = (depth - DEPTHS[i]) / long
      links[v] = i
      // A smooth curve through the links of the strap, a straight line below it.
      curve.set(i < LINKS ? [t, t * t * (3 - 2 * t), t * (1 - t) * (1 - t) * long, -t * t * (1 - t) * long] : [t, t, 0, 0], 4 * v)
    }
  }
}

/** Gives a piece of the pins a shape of its own, in the space of its group, that can be bent. */
function ownShape(mesh: Mesh): Part {
  const old = mesh.geometry
  const corners = old.index!.array
  const numbers = new Map<number, number>()
  const index = new Uint16Array(corners.length)
  corners.forEach((corner, i) => {
    if (!numbers.has(corner)) numbers.set(corner, numbers.size)
    index[i] = numbers.get(corner)!
  })
  const geometry = new BufferGeometry()
  geometry.setIndex(new BufferAttribute(index, 1))
  for (const [name, from] of Object.entries(old.attributes)) {
    const to = new BufferAttribute(new Float32Array(numbers.size * from.itemSize), from.itemSize)
    for (const [corner, i] of numbers) for (let k = 0; k < from.itemSize; k++) to.setComponent(i, k, from.getComponent(corner, k))
    geometry.setAttribute(name, to)
  }
  const position = geometry.getAttribute('position') as BufferAttribute
  const normal = geometry.getAttribute('normal') as BufferAttribute
  position.applyMatrix4(mesh.matrix)
  normal.applyNormalMatrix(new Matrix3().getNormalMatrix(mesh.matrix))
  new Matrix4().decompose(mesh.position, mesh.quaternion, mesh.scale)
  mesh.updateMatrix()
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  mesh.geometry = geometry
  return { position, normal, geometry, still: (position.array as Float32Array).slice(), stillNormal: (normal.array as Float32Array).slice(), links: new Int8Array(numbers.size), curve: new Float32Array(4 * numbers.size) }
}
