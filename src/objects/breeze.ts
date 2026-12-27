import { MathUtils } from 'three'

/** How far the window swings open, in radians. */
const WIDE = 0.42
const LEVER = Math.PI / 2 // it lies flat while the window is open

/** The window, which can be opened, and the wind that then comes in. */
export class Breeze {
  open = false
  /** Of the sash and of the lever on it, in radians. */
  swing = 0
  lever = 0
  readonly uniforms = {
    /** How hard it blows, 0 to about 1. */
    uWind: { value: 0 },
    /** Goes on faster in a gust, so that nothing jumps. */
    uBlown: { value: 0 },
  }
  private speed = 0
  private time = 0

  /** Says whether something still moves; `sash` when the window itself does. */
  step(seconds: number, calm: boolean): { moves: boolean; sash: boolean } {
    const { uWind, uBlown } = this.uniforms
    // First the lever, then the sash; the other way around when closing.
    const lever = this.open || this.swing > 0.02 ? LEVER : 0
    this.lever += MathUtils.clamp(lever - this.lever, -seconds * 5, seconds * 5)
    const goal = this.open && this.lever > LEVER * 0.7 ? WIDE : 0
    let sash = Math.abs(goal - this.swing) > 0.0004 || Math.abs(this.speed) > 0.0004
    if (calm || !sash) {
      sash = this.swing !== goal
      this.swing = goal
      this.speed = 0
    } else {
      // Like a heavy pane on a tight hinge, moved a little by the wind.
      this.speed += ((goal - this.swing) * 9 - this.speed * 5.4) * seconds
      this.swing = Math.max(0, this.swing + this.speed * seconds)
    }
    const turning = this.lever !== lever
    if (calm) return { moves: sash || turning, sash }
    this.time += seconds
    const t = this.time
    const gust = 0.42 + 0.3 * Math.sin(t * 0.53) + 0.2 * Math.sin(t * 0.91 + 1.3) + 0.12 * Math.sin(t * 2.3 + 0.6)
    const blows = Math.max(0.16, gust) * (this.swing / WIDE)
    uWind.value += (blows - uWind.value) * Math.min(1, seconds * (blows > uWind.value ? 1.8 : 1.1))
    if (!this.open && uWind.value < 0.002) uWind.value = 0
    uBlown.value += seconds * (0.8 + 0.9 * uWind.value)
    return { moves: uWind.value > 0 || sash || turning, sash }
  }
}

/** Moves the curtains, tied to the sides about two thirds of the way down: `at` in the room, `uWindow` as in bakedMaterial.ts. */
export const BLOW = /* glsl */ `
varying float vFold;
uniform float uWind;
uniform float uBlown;
uniform vec4 uWindow;
vec3 blow(vec3 at) {
  const float TIE = 0.64;
  float side = at.z < 0.0 ? -1.0 : 1.0;
  float down = clamp((uWindow.w - 0.024 - at.y) / (uWindow.w - uWindow.z - 0.03), 0.0, 1.0);
  // The side at the wall hardly moves, the free edge most.
  float loose = smoothstep(0.0, 0.42, uWindow.y - abs(at.z));
  float t = uBlown * 2.0 + side * 0.9;
  vec3 by = vec3(0.0);
  if (down < TIE) {
    float belly = sin(3.14159 * pow(down / TIE, 1.25));
    float wave = 0.56 + 0.34 * sin(t * 1.1 - down * 6.0) + 0.16 * sin(t * 2.3 - down * 9.0 + abs(at.z) * 14.0);
    by.x = 0.27 * uWind * belly * (0.12 + 0.88 * loose) * wave;
    by.z = side * uWind * belly * loose * (0.030 - 0.055 * sin(t * 0.9 - down * 5.0));
  } else {
    float tail = (down - TIE) / (1.0 - TIE);
    float wave = 0.56 + 0.36 * sin(t * 1.3 - tail * 3.0) + 0.18 * sin(t * 2.9 - tail * 5.0 + abs(at.z) * 18.0);
    float lift = tail * tail * (0.45 + 0.55 * tail);
    by.x = 0.44 * uWind * lift * wave;
    by.y = 0.17 * uWind * uWind * lift * wave;
    by.z = side * uWind * lift * (0.035 - 0.085 * sin(t * 1.2 - tail * 2.2));
  }
  return by;
}
`
