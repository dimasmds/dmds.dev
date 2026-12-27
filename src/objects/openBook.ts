import {
  BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, FrontSide, BackSide, Group, MathUtils, Matrix4, Mesh, ShaderMaterial, type Side, type Texture, Vector3,
} from 'three'
import type { SceneList } from '../room/roomModel'
import { PAGE, toThree } from '../camera/views'

/**
 * The open music book: two stacks of pages that bend into the spine, a leaf that
 * turns between them, and the cover that closes over it. Local axes: x to the
 * reader's right, y up the page, z towards the reader, 0 where the spine meets
 * the piano.
 */
const { width: W, height: H } = PAGE
const STEPS = 30
const COVER = 0.0008
const CLOSED_SPINE = -0.126 // the closed book stands a little left of the middle

/** Distances from the spine, closer together where the paper bends most. */
const ALONG = Array.from({ length: STEPS + 1 }, (_, i) => W * (i / STEPS) ** 1.7)

/** How steeply the paper rises from the spine when it lies flat, in radians. */
const rise = (s: number) => 0.95 * Math.exp(-s / 0.007) + 0.045 * Math.cos((Math.PI * s) / W)

/** The curve of a leaf turned by `angle`: 0 lies on the right, pi on the left. */
function curve(angle: number) {
  const points: { x: number; z: number; nx: number; nz: number }[] = []
  let x = 0
  let z = COVER + 0.0004
  ALONG.forEach((s, i) => {
    // The hand lifts the outer edge first, and the air holds it back later.
    const slope = angle + rise(s) * Math.cos(angle) + 1.5 * Math.sin(angle) * Math.cos(angle) * (s / W - 0.25)
    if (i) {
      x += Math.cos(slope) * (s - ALONG[i - 1])
      z += Math.sin(slope) * (s - ALONG[i - 1])
    }
    points.push({ x, z, nx: -Math.sin(slope), nz: Math.cos(slope) })
  })
  return points
}
const FLAT = curve(0)
const TOP = FLAT[STEPS].z

const VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPlace;
varying float vHeight;
void main() {
  vUv = uv;
  vHeight = position.z;
  vNormal = mat3(modelMatrix) * normal;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vPlace = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`

const FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uPaper;
uniform float uLeft;   // 1 when the spine is on the right of the page
uniform vec2 uShadow;  // of the turning leaf: how far from the spine, how dark
uniform vec4 uMark;    // where the music is: x, top, bottom, strength
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vPlace;
varying float vHeight;
void main() {
  vec3 normal = normalize(vNormal);
  vec3 toEye = normalize(cameraPosition - vPlace);
  // As in bakedMaterial.ts for things in the hand, and a little of the lamp on the piano.
  vec3 light = vec3(1.55, 1.37, 1.15) * (0.55 + 0.22 * dot(normal, toEye) + 0.2 * normal.y + 0.14 * dot(normal, vec3(-0.6, 0.7, -0.39)));
  vec3 color = uPaper;
  #ifdef PRINTED
    float s = mix(vUv.x, 1.0 - vUv.x, uLeft);
    float ink = pow(texture2D(uMap, vUv).r, 1.8); // thin lines stay dark from afar
    float y = 1.0 - vUv.y;
    float near = smoothstep(0.024, 0.011, abs(vUv.x - uMark.x - 0.006)) * smoothstep(0.022, 0.012, max(uMark.y - y, y - uMark.z));
    color *= mix(vec3(1.0), vec3(1.0, 0.70, 0.27), 0.75 * near * uMark.w);
    color *= mix(0.035, 1.0, ink);
    light *= 1.0 - 0.6 * exp(-s / 0.03); // deep in the fold
    light *= 1.0 - uShadow.y * (1.0 - smoothstep(uShadow.x * 0.55, uShadow.x + 0.1, s));
  #endif
  #ifdef EDGE
    color *= 0.80 + 0.12 * sin(vHeight * 9000.0) + 0.05 * sin(vHeight * 23000.0 + vPlace.y * 40.0);
  #endif
  #ifdef COVER
    color = texture2D(uMap, vUv).rgb * 0.57; // as light as the closed book in the hand
  #endif
  gl_FragColor = vec4(color * light, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const PAPER = new Vector3(0.95, 0.92, 0.84)
function surface(kind: 'PRINTED' | 'EDGE' | 'COVER' | '', side: Side, { map = null as Texture | null, left = false, paper = PAPER } = {}) {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side,
    defines: kind ? { [kind]: '' } : {},
    uniforms: {
      uMap: { value: map },
      uPaper: { value: paper },
      uLeft: { value: left ? 1 : 0 },
      uShadow: { value: [0, 0] },
      uMark: { value: [0, 0, 0, 0] },
    },
  })
}

/** Two rows of points, joined into a strip. */
function strip(points: number[][], normals: number[][], uvs: number[][]) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points.flat()), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals.flat()), 3))
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs.flat()), 2))
  const index: number[] = []
  for (let i = 0; i + 3 < points.length; i += 2) index.push(i, i + 2, i + 3, i, i + 3, i + 1)
  geometry.setIndex(index)
  return geometry
}

/** One side of a leaf. `back` is the side you see once it is turned. */
function leaf(back: boolean) {
  return strip(
    ALONG.flatMap(() => [[0, 0, 0], [0, 0, 0]]),
    ALONG.flatMap(() => [[0, 0, 1], [0, 0, 1]]),
    ALONG.flatMap((s) => [0, 1].map((v) => [back ? 1 - s / W : s / W, v])),
  )
}

function shape(geometry: BufferGeometry, points: ReturnType<typeof curve>, back: boolean) {
  const position = geometry.getAttribute('position')
  const normal = geometry.getAttribute('normal')
  const out = back ? -1 : 1
  points.forEach(({ x, z, nx, nz }, i) => {
    for (const row of [0, 1]) {
      position.setXYZ(i * 2 + row, x, row * H, z)
      normal.setXYZ(i * 2 + row, nx * out, 0, nz * out)
    }
  })
  position.needsUpdate = normal.needsUpdate = true
  geometry.computeBoundingSphere()
  return geometry
}

/** One half: pages, their cut edges, and the cover behind them. `out` is 1 on the right, -1 on the left. */
function half(out: 1 | -1, cover: Texture | null) {
  const group = new Group()
  const back = out < 0
  const page = new Mesh(shape(leaf(back), curve(back ? Math.PI : 0), back), surface('PRINTED', DoubleSide, { left: back }))
  const edge = surface('EDGE', DoubleSide)
  for (const y of [0, H]) {
    group.add(new Mesh(strip(FLAT.flatMap((p) => [[p.x * out, y, COVER], [p.x * out, y, p.z]]), FLAT.flatMap(() => Array(2).fill([0, y ? 1 : -1, 0])), FLAT.flatMap(() => [[0, 0], [0, 1]])), edge))
  }
  const far = FLAT[STEPS]
  group.add(new Mesh(strip([0, H].flatMap((y) => [[far.x * out, y, COVER], [far.x * out, y, far.z]]), Array(4).fill([out, 0, 0]), [[0, 0], [0, 1], [1, 0], [1, 1]]), edge))
  const board = new Mesh(new BoxGeometry(W, H, COVER - 0.0001).translate((out * W) / 2, H / 2, COVER / 2 + 0.00005), surface('', FrontSide, { paper: new Vector3(0.62, 0.6, 0.55) }))
  group.add(board, page)
  if (back && cover) {
    // The picture on the outside. Its rows start at the top, as in every glTF file.
    const front = strip([0, 1].flatMap((x) => [0, 1].map((y) => [-x * W, y * H, 0])), Array(4).fill([0, 0, -1]), [0, 1].flatMap((x) => [0, 1].map((y) => [x, 1 - y])))
    group.add(new Mesh(front, surface('COVER', DoubleSide, { map: cover })))
  }
  return { group, page }
}

export type Mark = { page: number; x: number; top: number; bottom: number }
type Goal = { open: boolean; /** Counted from 0. */ spread: number; mark: Mark | null }

export class OpenBook {
  readonly root = new Group()
  /** 0 closed, 1 open. The first bit only warms the light on the closed book. */
  open = 0
  private halves: { left: ReturnType<typeof half>; right: ReturnType<typeof half> }
  private front = new Mesh(leaf(false), surface('PRINTED', FrontSide))
  private back = new Mesh(leaf(true), surface('PRINTED', BackSide, { left: true }))
  /** Between the two halves while the book opens: the fold inside, and the spine. */
  private folds = [COVER + 0.0004, 0].map((z) => ({ z, mesh: new Mesh(strip(Array(4).fill([0, 0, 0]), Array(4).fill([0, 0, 1]), Array(4).fill([0, 0])), surface('', DoubleSide, { paper: z ? new Vector3(0.3, 0.28, 0.24) : PAPER })) }))
  private pivot = new Group()
  private shift = new Group()
  /** The spread on show, or the one being left and the way the leaf goes. */
  private spread = 0
  private turning: { to: number; t: number } | null = null
  private glow = 0

  constructor(private pages: Texture[], cover: Texture | null, place: SceneList['music']) {
    const front = new Vector3(...toThree(place.front))
    const up = new Vector3(...toThree(place.up))
    this.root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(up, front), up, front))
    this.root.position.set(...toThree(place.middle))
    this.halves = { left: half(-1, cover), right: half(1, null) }
    // The left half folds over the right one, where the two top pages meet.
    this.pivot.position.z = TOP
    this.halves.left.group.position.z = -TOP
    this.pivot.add(this.halves.left.group)
    this.shift.add(this.pivot, this.halves.right.group, this.front, this.back, ...this.folds.map((f) => f.mesh))
    this.root.add(this.shift)
    this.show()
  }

  get showing() {
    return this.open > 0.12
  }

  private print(mesh: Mesh, page: number) {
    ;(mesh.material as ShaderMaterial).uniforms.uMap.value = this.pages[page - 1]
    mesh.userData.thing = { object: 'd_music', item: page }
  }

  /** Put the right pages on the paper. */
  private show() {
    const { left, right } = this.halves
    const [low, high] = this.turning ? [this.spread, this.turning.to].sort((a, b) => a - b) : [this.spread, this.spread]
    this.print(left.page, low * 2 + 1)
    this.print(right.page, high * 2 + 2)
    this.print(this.front, low * 2 + 2)
    this.print(this.back, high * 2 + 1)
    this.front.visible = this.back.visible = !!this.turning
  }

  /** Move on by `step` seconds. Says whether there is more to come. */
  update(step: number, { open, spread, mark }: Goal) {
    const { left, right } = this.halves
    let moving = false
    const goal = open ? 1 : 0
    if (this.open !== goal) {
      this.open = MathUtils.clamp(this.open + Math.sign(goal - this.open) * (step / 1.35), 0, 1)
      moving = true
    }
    if (!this.showing) {
      this.spread = spread // turned while closed
      this.turning = null
      this.show()
    } else if (!this.turning && this.spread !== spread && this.open === 1) {
      this.turning = { to: spread, t: 0 }
      this.show()
    }
    // Open first and then slide to the middle: the baked light behind the closed book is black.
    this.pivot.rotation.y = Math.PI * (1 - MathUtils.smootherstep(this.open, 0.12, 0.8))
    this.shift.position.x = CLOSED_SPINE * (1 - MathUtils.smootherstep(this.open, 0.62, 1))

    const angle = this.pivot.rotation.y
    for (const { z, mesh } of this.folds) {
      mesh.visible = angle > 0
      const position = mesh.geometry.getAttribute('position')
      const [x, far] = [(z - TOP) * Math.sin(angle), TOP + (z - TOP) * Math.cos(angle)]
      for (const row of [0, 1]) {
        position.setXYZ(row, 0, row * H, z)
        position.setXYZ(2 + row, x, row * H, far)
      }
      position.needsUpdate = true
      mesh.geometry.computeBoundingSphere()
    }

    let shadow = [0, 0]
    let reach = 0
    if (this.turning) {
      moving = true
      const { to } = this.turning
      this.turning.t += step / 0.8
      if (this.turning.t >= 1) {
        this.spread = to
        this.turning = null
        this.show()
      } else {
        const t = MathUtils.smootherstep(this.turning.t, 0, 1)
        const angle = Math.PI * (to > this.spread ? t : 1 - t)
        const points = curve(angle)
        for (const p of points) p.z += 0.0003 // just clear of the page below
        shape(this.front.geometry, points, false)
        shape(this.back.geometry, points, true)
        reach = points[STEPS].x / W
        shadow = [Math.abs(reach), 0.42 * Math.sin(angle)]
      }
    }
    const uniforms = (mesh: Mesh) => (mesh.material as ShaderMaterial).uniforms
    uniforms(right.page).uShadow.value = reach > 0 ? shadow : [0, 0]
    uniforms(left.page).uShadow.value = reach < 0 ? shadow : [0, 0]

    // The marker fades in and out, and jumps from line to line.
    const lit = mark && !this.turning ? 1 : 0
    if (this.glow !== lit) {
      this.glow = Math.abs(lit - this.glow) < 0.01 ? lit : this.glow + (lit - this.glow) * Math.min(1, step * 9)
      moving = true
    }
    for (const { page } of [left, right]) {
      const value = uniforms(page).uMark.value as number[]
      if (mark && page.userData.thing.item === mark.page) uniforms(page).uMark.value = [mark.x, mark.top, mark.bottom, this.glow]
      else value[3] = mark ? 0 : Math.min(value[3], this.glow)
    }
    return moving
  }
}
