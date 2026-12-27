import { BufferAttribute, CustomBlending, Group, type IUniform, Mesh, PlaneGeometry, ShaderMaterial, SrcColorFactor, Texture, Vector3, ZeroFactor } from 'three'
import type { HourUniforms } from '../light/daylight'
import type { Lanyard } from './lanyard'
import shadow from './shadow.json'

const ROWS = 28
// From less light to how dark that looks on the screen, for red, green and blue: a bright wall hides more of it, and by
// day what is left comes from the warm side.
const EVENING = new Vector3(0.5, 0.5, 0.5)
const DAY = new Vector3(0.2, 0.225, 0.27)

/** What the lanyard keeps from the wall behind it, by day and in the evening. It moves along: see scripts/pack-shadow.mjs. */
export class LanyardShadow {
  readonly group = new Group()
  private readonly strips = shadow.strips.map((strip, n) => {
    const { wide, foot, top } = strip
    const shape = new PlaneGeometry(wide, top - foot, 4, ROWS)
    const uv = shape.getAttribute('uv')
    // Half a pixel in, away from the next strip.
    for (let i = 0; i < uv.count; i++) uv.setX(i, (n + 0.01 + 0.98 * uv.getX(i)) / shadow.strips.length)
    const position = shape.getAttribute('position') as BufferAttribute
    return { ...strip, shape, position, rest: (position.array as Float32Array).slice(), strength: { value: 0 } as IUniform<number> }
  })
  private readonly spot = new Vector3()
  private readonly dark = { value: EVENING.clone() }

  constructor(private readonly lanyard: Lanyard, wall: number, onReady: () => void) {
    const map = new Texture()
    const picture = new Image()
    picture.onload = () => {
      map.image = picture
      map.needsUpdate = true
      this.group.visible = true
      onReady()
    }
    picture.src = shadow.picture
    this.group.visible = false
    this.group.position.z = wall + 0.0008
    for (const { shape, strength } of this.strips) {
      const mesh = new Mesh(shape, new ShaderMaterial({
        uniforms: { map: { value: map }, uStrength: strength, uDark: this.dark },
        vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D map; uniform float uStrength; uniform vec3 uDark; varying vec2 vAt; void main() { gl_FragColor = vec4(pow(vec3(1.0 - uStrength * texture2D(map, vAt).r), uDark), 1.0); }`,
        transparent: true, depthWrite: false, toneMapped: false, blending: CustomBlending, blendSrc: ZeroFactor, blendDst: SrcColorFactor,
      }))
      mesh.raycast = () => {}
      mesh.frustumCulled = false
      mesh.renderOrder = -1
      this.group.add(mesh)
    }
    this.follow()
  }

  /** As much of it as the light it stands in the way of. `held` when the lanyard is away. */
  light({ uDay, uIndoors, uSky, uSunLow, uSunHigh }: HourUniforms, lamp: number, held: number) {
    this.dark.value.lerpVectors(EVENING, DAY, uDay.value)
    for (const { layer, light, strength } of this.strips) {
      const room = uIndoors.value * light.room
      const sky = uSky.value.y * light.sky
      const all = room + sky + uSunLow.value.y * light.low + uSunHigh.value.y * light.high + lamp * (light.lamp + light.bounce)
      strength.value = ((1 - held) * (layer === 'sky' ? sky : room)) / Math.max(all, 1e-4)
    }
  }

  /** To where the lanyard is now. */
  follow() {
    const { place } = this.lanyard
    for (const { middle, foot, top, off, position, rest } of this.strips) {
      for (let i = 0; i < position.count; i++) {
        const high = (foot + top) / 2 + rest[3 * i + 1]
        this.lanyard.spot(place.y + off[1] - high, middle + rest[3 * i] - off[0] - place.x, this.spot)
        position.setXY(i, place.x + off[0] + this.spot.x, place.y + off[1] + this.spot.y)
      }
      position.needsUpdate = true
    }
  }
}
