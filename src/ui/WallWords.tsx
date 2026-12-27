import '@fontsource-variable/schibsted-grotesk/wght.css'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { CanvasTexture, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { flight } from '../camera/flight'
import type { Words } from './words'

/**
 * Words that are written on the walls of the room, so that a lamp or a plant can stand in front of them.
 */

/** Where a surface is, which way one reads along it, and which way it faces. */
const SURFACES = {
  desk: { place: (u: number, z: number) => [u, z, -1.247], turn: 0, along: 1 },
  shelf: { place: (u: number, z: number) => [u, z, -1.229], turn: 0, along: 1 }, // the back of it
  drawer: { place: (u: number, z: number) => [u, z, -0.728], turn: 0, along: 1 }, // the front of the desk
  window: { place: (u: number, z: number) => [-1.497, z, -u], turn: Math.PI / 2, along: 1 },
  piano: { place: (u: number, z: number) => [u, z, 1.247], turn: Math.PI, along: -1 },
} as const

/** In metres: the upper left corner on its surface, how wide the text may get, and the height of its letters. */
type Place = { on: keyof typeof SURFACES; at: [u: number, z: number]; wide: number; title: number; more: number; lit?: true /* bright at night too */; stretch?: number /* taller letters, to be read from above */ }

const PLACES: Record<string, { wide: Place; tall?: Place }> = {
  Piano: {
    wide: { on: 'piano', at: [0.74, 1.66], wide: 0.76, title: 0.13, more: 0.046 },
    tall: { on: 'piano', at: [-0.27, 2.36], wide: 1.0, title: 0.12, more: 0.052 },
  },
  Window: {
    wide: { on: 'window', at: [-1.18, 1.86], wide: 0.62, title: 0.115, more: 0.044 },
    tall: { on: 'window', at: [-0.5, 2.5], wide: 1.05, title: 0.1, more: 0.047 },
  },
  Shelf: {
    wide: { on: 'desk', at: [-0.58, 1.14], wide: 0.38, title: 0.075, more: 0.032 },
    tall: { on: 'desk', at: [-1.4, 2.26], wide: 0.8, title: 0.1, more: 0.043 },
  },
  Pins: {
    wide: { on: 'desk', at: [0.06, 1.88], wide: 0.27, title: 0.053, more: 0.0195 },
    tall: { on: 'desk', at: [-0.57, 2.2], wide: 0.56, title: 0.064, more: 0.028 },
  },
  Desk: {
    wide: { on: 'desk', at: [1.1, 1.71], wide: 0.38, title: 0.056, more: 0.024 },
    tall: { on: 'desk', at: [0.42, 2.13], wide: 0.9, title: 0.088, more: 0.04 },
  },
  ThinkPad: { wide: { on: 'drawer', at: [0.5, 0.727], wide: 0.42, title: 0.034, more: 0.015 }, tall: { on: 'drawer', at: [0.79, 0.722], wide: 0.33, title: 0.036, more: 0.0165 } },
  Keyboard: { wide: { on: 'drawer', at: [0.2, 0.721], wide: 0.4, title: 0.032, more: 0.0115, stretch: 1.4 }, tall: { on: 'drawer', at: [0.2, 0.727], wide: 0.32, title: 0.03, more: 0.013, stretch: 1.55 } },
  Clock: {
    wide: { on: 'desk', at: [1.06, 1.735], wide: 0.32, title: 0.1, more: 0.0225 },
    tall: { on: 'desk', at: [0.69, 2.0], wide: 0.38, title: 0.1, more: 0.0225 },
  },
  Books: { wide: { on: 'shelf', at: [-0.9, 1.478], wide: 0.24, title: 0.042, more: 0.018, lit: true }, tall: { on: 'shelf', at: [-0.9, 1.478], wide: 0.22, title: 0.04, more: 0.017, lit: true } },
  Games: { wide: { on: 'shelf', at: [-1.02, 1.09], wide: 0.33, title: 0.041, more: 0.0165, lit: true }, tall: { on: 'shelf', at: [-1.04, 1.07], wide: 0.27, title: 0.038, more: 0.0165, lit: true } },
  Headphones: { wide: { on: 'shelf', at: [-1.2, 1.08], wide: 0.36, title: 0.038, more: 0.0155, lit: true }, tall: { on: 'shelf', at: [-1.36, 1.1], wide: 0.3, title: 0.034, more: 0.0145, lit: true } },
  Painting: { wide: { on: 'piano', at: [-0.27, 1.27], wide: 0.9, title: 0.05, more: 0.022 }, tall: { on: 'piano', at: [-0.38, 1.27], wide: 0.64, title: 0.055, more: 0.024 } },
  Book: { wide: { on: 'piano', at: [-0.29, 1.08], wide: 0.19, title: 0.042, more: 0.0148 }, tall: { on: 'piano', at: [-0.51, 1.275], wide: 0.42, title: 0.045, more: 0.0185 } },
  Keys: { wide: { on: 'piano', at: [-0.3, 1.022], wide: 0.25, title: 0.036, more: 0.0145 } },
}
/** Whether the words have a wall here. Otherwise they have to go on the glass. */
export const hasWall = (view: string, tall: boolean) => !!PLACES[view] && !(tall && view === 'Keys')

const FONT = '"Schibsted Grotesk Variable", system-ui, sans-serif'
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches

const vertexShader = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`
const fragmentShader = /* glsl */ `
uniform sampler2D uText;
uniform float uShow;
uniform float uInk;
varying vec2 vAt;
void main() {
  // Written from left to right, line after line.
  float there = smoothstep(0.0, 0.3, uShow * 1.75 - 0.9 * vAt.x - 0.5 * (1.0 - vAt.y));
  vec4 text = texture2D(uText, vAt);
  float change = smoothstep(0.0, 0.2, abs(uInk - 0.5));
  gl_FragColor = vec4(mix(vec3(1.0, 0.972, 0.925), vec3(0.115, 0.105, 0.095), step(0.5, uInk)), text.a * there * change * mix(1.0, 0.92, uInk));
}`

class Lettering {
  goal = 1
  show = 0
  mesh = new Mesh(new PlaneGeometry(), new ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthWrite: false, uniforms: { uText: { value: null }, uShow: { value: 0 }, uInk: { value: 0 } } }))
  constructor(readonly key: string, readonly place: Place, private anisotropy: number) {
    this.mesh.raycast = () => {}
    this.mesh.renderOrder = -1 // clear things in front of it come later
  }

  write({ title, more }: Words) {
    const { on, at, wide, title: high, more: small, stretch = 1 } = this.place
    const scale = Math.min(1700 / wide, 64 / small) // pixels per metre
    const canvas = document.createElement('canvas')
    const c = canvas.getContext('2d')!
    const font = (part: 'title' | 'more') => {
      c.font = part === 'title' ? `500 ${high * scale}px ${FONT}` : `400 ${small * scale}px ${FONT}`
      c.letterSpacing = `${(part === 'title' ? -0.028 * high : 0) * scale}px`
      c.textBaseline = 'alphabetic'
      c.fillStyle = '#fff'
    }
    const fill = (text: string, width: number) => text.split(' ').reduce<string[]>((lines, word) => {
      const longer = `${lines.at(-1)} ${word}`
      if (lines.length && c.measureText(longer).width <= width) lines[lines.length - 1] = longer
      else lines.push(word)
      return lines
    }, [])
    /** Lines of about the same length, so that no word is left alone. */
    const wrap = (text: string) => {
      let width = (wide - 0.1 * small) * scale
      const { length } = fill(text, width)
      while (length > 1 && fill(text, width * 0.96).length === length && fill(text, width * 0.96).every((line) => c.measureText(line).width <= width * 0.96)) width *= 0.96
      return fill(text, width)
    }
    font('title')
    const first = wrap(title)
    font('more')
    const second = more ? wrap(more) : []
    const tall = high * (0.98 * first.length + 0.12) + (second.length ? 0.12 * high + small * 1.36 * second.length : 0)
    canvas.width = Math.ceil(wide * scale)
    canvas.height = Math.ceil(tall * scale)
    font('title')
    first.forEach((line, i) => c.fillText(line, 0, (0.8 + 0.98 * i) * high * scale))
    font('more')
    c.globalAlpha = 0.86
    second.forEach((line, i) => c.fillText(line, 0.004 * scale * high, (high * (0.98 * first.length + 0.24) + small * (0.9 + 1.36 * i)) * scale))

    const texture = new CanvasTexture(canvas)
    texture.anisotropy = this.anisotropy
    const { uniforms } = this.mesh.material
    uniforms.uText.value?.dispose()
    uniforms.uText.value = texture
    const { place, turn, along } = SURFACES[on]
    this.mesh.position.set(...(place(at[0] + (along * wide) / 2, at[1] - (stretch * tall) / 2) as [number, number, number]))
    this.mesh.rotation.y = turn
    this.mesh.scale.set(wide, stretch * tall, 1)
  }

  dispose() {
    this.mesh.removeFromParent()
    this.mesh.material.uniforms.uText.value?.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}

let now: Lettering | undefined
const spot = new Vector3()
/** Whether a point on a wall is on the words. */
export function onWords(point: Vector3 | undefined) {
  if (!point || !now) return false
  const { x, y, z } = now.mesh.worldToLocal(spot.copy(point))
  return Math.abs(x) < 0.52 && Math.abs(y) < 0.52 && Math.abs(z) < 0.03
}

type Props = {
  view: string
  tall: boolean
  words: Words | null
  /** Dark letters, for light walls. */
  ink: boolean
}

export function WallWords({ view, tall, words, ink }: Props) {
  const { scene, gl, invalidate } = useThree()
  const all = useRef<Lettering[]>([])
  const tone = useRef(ink ? 1 : 0)
  const title = words?.title
  const more = words?.more
  // The time changes in place; anything else is written again.
  const key = words && hasWall(view, tall) ? `${view} ${tall} ${view === 'Clock' ? '' : title}` : ''

  useEffect(() => {
    let stopped = false
    const write = () => {
      if (stopped) return
      if (now?.key !== key) {
        for (const old of all.current) old.goal = 0
        now = undefined
        if (key) {
          const { wide, tall: other } = PLACES[view]
          now = new Lettering(key, (tall && other) || wide, gl.capabilities.getMaxAnisotropy())
          all.current.push(now)
          scene.add(now.mesh)
        }
      }
      if (now && title) now.write({ title, more })
      invalidate()
    }
    const fonts = [`500 40px ${FONT}`, `400 40px ${FONT}`]
    if (fonts.every((font) => document.fonts.check(font))) write()
    else Promise.all(fonts.map((font) => document.fonts.load(font))).then(write, write)
    return () => {
      stopped = true
    }
  }, [gl, invalidate, key, more, scene, tall, title, view])
  useEffect(() => () => {
    for (const it of all.current) it.dispose()
    all.current = []
    now = undefined
  }, [])
  useEffect(() => invalidate(), [ink, invalidate])

  useFrame((_, delta) => {
    const step = CALM ? 1 : Math.min(delta, 0.05)
    let moving = false
    const goal = ink ? 1 : 0
    if (tone.current !== goal) {
      tone.current = goal > tone.current ? Math.min(goal, tone.current + step * 1.1) : Math.max(goal, tone.current - step * 1.1)
      moving = true
    }
    for (const it of [...all.current]) {
      if (it.goal) {
        // Once the visitor is there.
        if (it.show < 1 && !flight.active) it.show = Math.min(1, it.show + step / 1.1)
        if (it.show < 1) moving = true
      } else {
        it.show -= step / 0.35
        moving = true
        if (it.show <= 0) {
          it.dispose()
          all.current.splice(all.current.indexOf(it), 1)
          continue
        }
      }
      it.mesh.material.uniforms.uShow.value = it.show
      it.mesh.material.uniforms.uInk.value = it.place.lit ? 1 : tone.current
    }
    if (moving) invalidate()
  })
  return null
}
