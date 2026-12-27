import { ClampToEdgeWrapping, CustomBlending, DataTexture, DataUtils, FloatType, HalfFloatType, type IUniform, LinearFilter, Matrix4, Mesh, NearestFilter, OneFactor, OneMinusDstColorFactor, PlaneGeometry, RedFormat, RGBAFormat, ShaderMaterial, Vector3 } from 'three'
import { type Point, toThree } from '../camera/views'

/**
 * The mechanical keyboard on the desk: keys that go down and click, and a light under each of them.
 * The caps are numbered from 1, in the order of blender/keyboards.py.
 */

const UNIT = 0.01905
const [COLUMNS, ROWS] = [16, 6]
const TRAVEL = 0.0034
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches

/** What each cap is called by the browser, and how wide it is. */
const LAYOUT: [code: string, wide?: number][][] = [
  ['Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'PrintScreen', 'Pause', 'Delete'].map((code) => [code]),
  [...['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'].map((code): [string] => [code]), ['Backspace', 2], ['Home']],
  [['Tab', 1.5], ...[...'QWERTYUIOP'].map((key): [string] => [`Key${key}`]), ['BracketLeft'], ['BracketRight'], ['Backslash', 1.5], ['PageUp']],
  [['CapsLock', 1.75], ...[...'ASDFGHJKL'].map((key): [string] => [`Key${key}`]), ['Semicolon'], ['Quote'], ['Enter', 2.25], ['PageDown']],
  [['ShiftLeft', 2.25], ...[...'ZXCVBNM'].map((key): [string] => [`Key${key}`]), ['Comma'], ['Period'], ['Slash'], ['ShiftRight', 1.75], ['ArrowUp'], ['End']],
  [['ControlLeft', 1.25], ['MetaLeft', 1.25], ['AltLeft', 1.25], ['Space', 6.25], ['AltRight'], ['Fn'], ['ControlRight'], ['ArrowLeft'], ['ArrowDown'], ['ArrowRight']],
]
type Cap = { code: string; column: number; row: number; wide: number }
const CAPS: Cap[] = LAYOUT.flatMap((line, row) => {
  let x = 0
  return line.map(([code, wide = 1]) => ({ code, column: (x += wide) - wide / 2 - 0.5, row, wide }))
})
const NUMBERS = new Map(CAPS.map(({ code }, i) => [code, i + 1]))
/** The red one, which changes the lights. */
export const RED = 1

type Colour = [number, number, number]
const mix = (a: Colour, b: Colour, part: number): Colour => [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part, a[2] + (b[2] - a[2]) * part]
const times = (a: Colour, by: number): Colour => [a[0] * by, a[1] * by, a[2] * by]
const hue = (h: number): Colour => [0, 2 / 3, 1 / 3].map((off) => Math.min(1, Math.max(0, Math.abs((((h + off) % 1) + 1) % 1 * 6 - 3) - 1)) ** 1.6) as Colour
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const soft = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n))
/** The same every time, 0 to 1. */
const dice = (n: number) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1

const LAVENDER: Colour = [0.36, 0.26, 1]

type Moment = { t: number; heat: Float32Array }
type Show = { name: string; ring: number; light: (column: number, row: number, now: Moment) => Colour }

const SHOWS: Show[] = [
  {
    name: 'Rainbow, passing by', ring: 0.8,
    light(column, row, { t }) {
      const way = column + 0.9 * (ROWS - row) - (((t * 5.2) % 34) - 6)
      return mix(times(LAVENDER, 0.72), hue(way / 7.5 + 0.55), soft(1.5 - Math.abs(way) / 2.8))
    },
  },
  {
    name: 'Aurora', ring: 0.7,
    light(column, row, { t }) {
      const wave = Math.sin(column * 0.42 + t * 0.55 + Math.sin(row * 0.7 + t * 0.4)) * 0.5 + 0.5
      const fold = Math.sin(column * 0.85 - t * 0.8 + row * 0.35) * 0.5 + 0.5
      return times(mix(mix([0.02, 0.95, 0.42], [0.02, 0.55, 0.9], wave), [0.5, 0.1, 0.95], soft(fold * wave * 1.7 - 0.3)), 0.12 + 0.8 * fold ** 1.5)
    },
  },
  { name: 'Drops', ring: 1.5, light: () => [0.006, 0.02, 0.09] },
  {
    name: 'Warm hands', ring: 0,
    light(column, row, { t, heat }) {
      const warm = heat[row * COLUMNS + column] + 0.1 + 0.05 * Math.sin(t * 1.7 + column * 1.3 + row * 2.1)
      return times(mix(mix([0.3, 0.01, 0.12], [1, 0.12, 0.01], soft(warm * 2)), [1, 0.62, 0.22], soft(warm * 1.4 - 0.5)), Math.min(1.5, warm * 1.5))
    },
  },
  {
    name: 'Stargazing', ring: 0.5,
    light(column, row, { t }) {
      const cell = row * COLUMNS + column
      const turn = t * 0.22 + dice(cell) * 7
      const star = dice(cell * 3.3 + Math.floor(turn)) > 0.78 ? Math.sin((turn % 1) * Math.PI) ** 3 : 0
      const falling = column + row * 2.2 - (((t * 24) % 170) - 4)
      const tail = falling < 0.5 && falling > -6 && Math.abs(row - 0.45 * column + 2) < 0.8 ? 1 + falling / 6 : 0
      return mix([0.008, 0.016, 0.1], [0.85, 0.9, 1], clamp(star + tail))
    },
  },
  { name: 'Lights out', ring: 0, light: () => [0, 0, 0] },
]

type Ring = { column: number; row: number; since: number; tint: Colour }

export type BoardUniforms = { uLeds: IUniform<DataTexture>; uPressed: IUniform<DataTexture>; uToBoard: IUniform<Matrix4>; uBoardUp: IUniform<Vector3> }

export class Keyboard {
  readonly uniforms: BoardUniforms
  /** The light that falls on the desk around it. */
  readonly spill: Mesh
  /** Four corners of the top of the caps, in Blender axes. */
  readonly corners: Point[]
  /** The show that is on. */
  show = 0
  /** Asks for a new picture. */
  onChange?: () => void
  private down = new Set<number>()
  private depth = new Float32Array(96)
  private leds = new Uint16Array(COLUMNS * ROWS * 4).fill(DataUtils.toHalfFloat(1))
  private old = new Float32Array(COLUMNS * ROWS * 3)
  private now = new Float32Array(COLUMNS * ROWS * 3)
  private heat = new Float32Array(COLUMNS * ROWS)
  private flash = new Float32Array(COLUMNS * ROWS)
  private rings: Ring[] = []
  private changed = -10
  private t = CALM ? 2.6 : 0
  private clock = 0
  private typed = -10
  private noise?: AudioBuffer

  constructor({ place, tilt }: { place: Point; tilt: number }, desk: { high: number; front: number }) {
    const lean = (tilt * Math.PI) / 180
    const on = ([x, y, z]: Point): Point => [place[0] + x, place[1] + y * Math.cos(lean) - z * Math.sin(lean), place[2] + y * Math.sin(lean) + z * Math.cos(lean)]
    const [o, x, y, z] = ([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]] as Point[]).map((p) => new Vector3(...toThree(on(p))))
    const toBoard = new Matrix4().makeBasis(x.sub(o), y.sub(o), z.sub(o)).setPosition(o).invert()
    this.corners = [-1, 1].flatMap((side) => [-1, 1].map((end) => on([side * 8.2 * UNIT, end * 3.2 * UNIT, 0.027])))
    const leds = new DataTexture(this.leds, COLUMNS, ROWS, RGBAFormat, HalfFloatType)
    Object.assign(leds, { minFilter: LinearFilter, magFilter: LinearFilter, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, needsUpdate: true })
    const pressed = new DataTexture(this.depth, this.depth.length, 1, RedFormat, FloatType)
    Object.assign(pressed, { minFilter: NearestFilter, magFilter: NearestFilter, needsUpdate: true })
    this.uniforms = { uLeds: { value: leds }, uPressed: { value: pressed }, uToBoard: { value: toBoard }, uBoardUp: { value: z.clone().normalize() } }

    const [near, far] = [desk.front + 0.002, place[1] + 0.25] // up to the edge of the desk
    this.spill = new Mesh(new PlaneGeometry(0.72, far - near), new ShaderMaterial({
      uniforms: { uLeds: this.uniforms.uLeds, uToBoard: this.uniforms.uToBoard },
      transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneMinusDstColorFactor, blendDst: OneFactor, // what is white already stays as it is
      vertexShader: /* glsl */ `
uniform mat4 uToBoard;
varying vec2 vOn;
void main() {
  vOn = (uToBoard * modelMatrix * vec4(position, 1.0)).xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
      fragmentShader: /* glsl */ `
${LEDS}
varying vec2 vOn;
void main() {
  vec2 edge = vec2(0.152, 0.057);
  vec2 at = clamp(vOn, -edge, edge);
  float far = max(0.0, length(vOn - clamp(vOn, -vec2(0.159, 0.064), vec2(0.159, 0.064))));
  // Further away it comes from more of the lights at once.
  vec2 wide = vec2(0.012 + 0.5 * far);
  vec3 light = 0.4 * led(at) + 0.15 * (led(at + wide * vec2(1, 0)) + led(at - wide * vec2(1, 0)) + led(at + wide * vec2(0, 1)) + led(at - wide * vec2(0, 1)));
  float fade = smoothstep(0.19, 0.0, far);
  gl_FragColor = vec4(light * (0.1 * exp(-far / 0.02) + 0.045 * exp(-far / 0.07)) * fade, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    }))
    this.spill.position.set(place[0], desk.high + 0.0007, -(near + far) / 2)
    this.spill.rotation.x = -Math.PI / 2
    this.spill.raycast = () => {}
  }

  static numberOf = (code: string) => NUMBERS.get(code)
  get about() {
    return SHOWS[this.show]
  }

  press(number: number, sound: AudioContext) {
    const cap = CAPS[number - 1]
    if (!cap || this.down.has(number)) return
    this.down.add(number)
    this.click(sound, cap, true)
    this.typed = this.clock
    for (let column = 0; column < COLUMNS; column++) {
      for (let row = 0; row < ROWS; row++) {
        const cell = row * COLUMNS + column
        const far = Math.hypot(Math.max(0, Math.abs(column - cap.column) - (cap.wide - 1) / 2), row - cap.row)
        if (far < 0.6) this.flash[cell] = 1
        this.heat[cell] = Math.min(1.25, this.heat[cell] + 0.5 * Math.exp(-far * far * 0.8))
      }
    }
    this.ring(cap.column, cap.row)
    this.onChange?.()
  }

  release(number: number, sound?: AudioContext) {
    if (!this.down.delete(number)) return
    if (sound) this.click(sound, CAPS[number - 1], false)
    this.onChange?.()
  }

  releaseAll() {
    for (const number of [...this.down]) this.release(number)
  }

  /** The next show, which spreads from the red key. */
  next(way = 1) {
    this.old.set(this.now)
    this.changed = this.clock
    this.show = (this.show + way + SHOWS.length) % SHOWS.length
    this.rings = []
    this.onChange?.()
    return this.show
  }

  private ring(column: number, row: number) {
    if (!this.about.ring || CALM) return
    this.rings.push({ column, row, since: this.clock, tint: hue(this.clock * 0.13 + column * 0.045) })
    if (this.rings.length > 12) this.rings.shift()
  }

  /** Moves everything on by some seconds. Says whether that goes on when nobody looks closely. */
  step(seconds: number, watched: boolean) {
    this.clock += seconds
    if (!CALM) this.t += seconds
    let busy = false
    let moved = false
    for (let number = 1; number <= CAPS.length; number++) {
      const goal = this.down.has(number) ? TRAVEL : 0
      const old = this.depth[number]
      if (old === goal) continue
      const next = old + (goal - old) * Math.min(1, seconds * (goal ? 70 : 32))
      this.depth[number] = Math.abs(next - goal) < 0.00004 ? goal : next
      busy = moved = true
    }
    if (moved) this.uniforms.uPressed.value.needsUpdate = true

    // Without anyone typing, a drop falls now and then.
    const { light, ring } = this.about
    if (watched && ring > 1 && this.clock - this.typed > 2.2 && dice(Math.floor(this.clock * 60)) < seconds * 1.1) this.ring(dice(this.clock) * 15, dice(this.clock + 5) * 5)
    this.rings = this.rings.filter(({ since }) => this.clock - since < 1.7)
    const since = this.clock - this.changed
    if (this.rings.length || since < 1.1) busy = true
    const moment = { t: this.t, heat: this.heat }
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const cell = row * COLUMNS + column
        let colour = light(column, row, moment)
        for (const it of this.rings) {
          const age = this.clock - it.since
          const by = ring * soft(1.25 - Math.abs(Math.hypot(column - it.column, row - it.row) - age * 11) / 1.6) * (1 - age / 1.7) ** 1.5
          colour = [colour[0] + it.tint[0] * by, colour[1] + it.tint[1] * by, colour[2] + it.tint[2] * by]
        }
        if (this.show !== SHOWS.length - 1) colour = mix(colour, [1.5, 1.4, 1.5], 0.8 * this.flash[cell])
        // A new show starts at the red key.
        const there = CALM ? 1 : soft((since * 24 - Math.hypot(column, row * 1.2)) / 3)
        for (let k = 0; k < 3; k++) {
          this.now[cell * 3 + k] = this.old[cell * 3 + k] + (colour[k] - this.old[cell * 3 + k]) * there
          this.leds[((ROWS - 1 - row) * COLUMNS + column) * 4 + k] = DataUtils.toHalfFloat(this.now[cell * 3 + k])
        }
        if (this.flash[cell] > 0 || this.heat[cell] > 0.001) busy = true
        this.flash[cell] = Math.max(0, this.flash[cell] - seconds * 3.2)
        this.heat[cell] = this.heat[cell] > 0.001 ? this.heat[cell] * Math.exp(-seconds * 0.55) : 0
      }
    }
    this.uniforms.uLeds.value.needsUpdate = true
    return busy || (watched && !CALM && this.show !== SHOWS.length - 1)
  }

  /** Plastic on plastic: a short tick on top of a small deep knock. */
  private click(context: AudioContext, { column, wide }: Cap, down: boolean) {
    const now = context.currentTime + 0.002
    this.noise ??= (() => {
      const buffer = new AudioBuffer({ length: Math.round(context.sampleRate * 0.12), sampleRate: context.sampleRate })
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      return buffer
    })()
    const out = new StereoPannerNode(context, { pan: (column / 7.5 - 1) * 0.35 })
    out.connect(context.destination)
    const own = (0.93 + 0.14 * Math.random()) / (1 + 0.09 * (wide - 1)) // larger caps sound deeper
    const burst = (frequency: number, Q: number, loud: number, short: number) => {
      const source = new AudioBufferSourceNode(context, { buffer: this.noise })
      const filter = new BiquadFilterNode(context, { type: 'bandpass', frequency: frequency * own, Q })
      const gain = new GainNode(context, { gain: 0 })
      source.connect(filter).connect(gain).connect(out)
      gain.gain.setValueAtTime(loud, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + short)
      source.start(now, Math.random() * 0.02, short + 0.01)
      return source
    }
    if (!down) return void burst(2500, 1.1, 0.1, 0.02)
    burst(3100, 0.9, 0.13, 0.012)
    burst(760, 1.4, 0.55, 0.045)
    const knock = new OscillatorNode(context, { type: 'sine', frequency: 215 * own })
    const gain = new GainNode(context, { gain: 0 })
    knock.connect(gain).connect(out)
    knock.frequency.exponentialRampToValueAtTime(120 * own, now + 0.05)
    gain.gain.setValueAtTime(0.22, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07)
    knock.start(now)
    knock.stop(now + 0.08)
  }
}

const LEDS = /* glsl */ `
uniform sampler2D uLeds;
/** The colour of the lights below a place on the board, in metres from its middle. */
vec3 led(vec2 at) { return texture2D(uLeds, at / ${UNIT} / vec2(${COLUMNS}.0, ${ROWS}.0) + 0.5).rgb; }
`

/** Keys that go down, and their light: through the letters, between the caps and on the plate below. */
export const BOARD = {
  vertexPars: /* glsl */ `
attribute float _item;
uniform sampler2D uPressed;
uniform mat4 uToBoard;
uniform vec3 uBoardUp;
varying vec3 vOnBoard;
`,
  vertex: /* glsl */ `
  vec4 placed = modelMatrix * vec4(transformed, 1.0);
  placed.xyz -= uBoardUp * texelFetch(uPressed, ivec2(int(_item + 0.5), 0), 0).r;
  vOnBoard = (uToBoard * placed).xyz;
  vec4 mvPosition = viewMatrix * placed;
  gl_Position = projectionMatrix * mvPosition;`,
  fragmentPars: `${LEDS}\nuniform vec3 uBoardUp;\nvarying vec3 vOnBoard;\n`,
  fragment: /* glsl */ `
  vec3 below = led(vOnBoard.xy);
  #ifdef PLATE
    totalEmissiveRadiance = 1.5 * below;
  #else
    #ifdef USE_EMISSIVEMAP
      // Clear plastic: it shows the colour of the light and little of the room.
      float letter = smoothstep(0.03, 0.42, luma(texture2D(emissiveMap, vEmissiveMapUv).rgb));
      float lit = saturate(3.0 * max(below.r, max(below.g, below.b)));
      diffuseColor.rgb *= 1.0 - 0.85 * letter * lit;
      totalEmissiveRadiance = 0.9 * below * letter;
    #else
      totalEmissiveRadiance = vec3(0.0);
    #endif
    // What shines up between the caps, on their sides and on the inside of the case.
    float level = exp(-max(0.0, vOnBoard.z - 0.0172) / 0.0036);
    float upright = 1.0 - pow2(saturate(dot(normal, mat3(viewMatrix) * uBoardUp)));
    vec2 inside = step(abs(vOnBoard.xy), vec2(0.1534, 0.0582));
    totalEmissiveRadiance += (diffuseColor.rgb + 0.01) * below * (1.9 * level * upright + 0.02) * inside.x * inside.y;
  #endif`,
}
