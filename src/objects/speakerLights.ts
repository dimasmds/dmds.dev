import { Mesh, PlaneGeometry, ShaderMaterial, type Vector3 } from 'three'
import type { RadioState } from '../sound/radio'

const WIDE = 0.052 // metres
const SLOPE = Math.atan(0.42) // of the touch surface, towards the visitor

/** The four lights below the top of the speaker: round and round while it looks for a station, then up and down with the radio. */
export class SpeakerLights {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly uniforms = { uTime: { value: 0 }, uOn: { value: 0 }, uTurn: { value: 0 } }
  private state: RadioState = 'off'

  constructor(top: Vector3, private readonly calm: boolean) {
    this.mesh = new Mesh(new PlaneGeometry(WIDE, WIDE), new ShaderMaterial({ uniforms: this.uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false }))
    this.mesh.position.copy(top)
    this.mesh.rotation.set(SLOPE - Math.PI / 2, Math.PI, 0, 'YXZ') // the visitor stands on the side of the desk
    this.mesh.position.y += 0.0009
    this.mesh.raycast = () => {} // the speaker below is there for that
    this.mesh.visible = false
  }

  set(state: RadioState) {
    this.state = state
  }

  /** Whether there is more to come. */
  step(delta: number) {
    const { uTime, uOn, uTurn } = this.uniforms
    const to = (now: number, goal: number, speed: number) => (Math.abs(goal - now) < 0.01 ? goal : now + (goal - now) * Math.min(1, delta * speed))
    const on = this.state === 'on' || this.state === 'tuning' ? 1 : 0
    uOn.value = to(uOn.value, on, 7)
    uTurn.value = to(uTurn.value, this.state === 'tuning' && !this.calm ? 1 : 0, 6)
    if (!this.calm) uTime.value = (uTime.value + delta) % 1000
    this.mesh.visible = uOn.value > 0
    return uOn.value !== on
  }
}

const vertexShader = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = (uv - 0.5) * 2.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const fragmentShader = /* glsl */ `
uniform float uTime, uOn, uTurn;
varying vec2 vAt;
void main() {
  // Coloured dots that shine through the white cover, each with a little of its colour around it.
  vec3 light = vec3(0.0);
  float cover = 0.0;
  for (int i = 0; i < 4; i++) {
    float n = float(i);
    vec3 colour = i == 0 ? vec3(0.03, 0.20, 1.0) : i == 1 ? vec3(1.0, 0.03, 0.02) : i == 2 ? vec3(1.0, 0.40, 0.0) : vec3(0.01, 0.50, 0.07);
    float beat = 0.5 + 0.28 * sin(uTime * (5.1 + n * 1.3) + n * 2.1) + 0.22 * sin(uTime * (8.7 - n * 0.9) + n);
    vec2 row = vec2((n - 1.5) * 0.42, (beat - 0.5) * 0.42);
    float turn = uTime * 5.0 + n * 1.5708;
    vec2 at = mix(row, 0.46 * vec2(cos(turn), sin(turn)), uTurn);
    float far = length(vAt - at);
    float here = max(smoothstep(0.175, 0.12, far), 0.45 * exp(-far * far * 18.0));
    light += colour * here;
    cover = 1.0 - (1.0 - cover) * (1.0 - here);
  }
  gl_FragColor = vec4(light / max(cover, 0.001), cover * uOn * smoothstep(1.0, 0.8, length(vAt)));
  #include <colorspace_fragment>
}`
