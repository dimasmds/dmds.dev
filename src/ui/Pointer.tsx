import type { CameraControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { type Intersection, Plane, Raycaster, Vector2, Vector3 } from 'three'
import { flight } from '../camera/flight'
import type { Piano } from '../sound/piano'
import type { Spin } from '../room/RoomScene'
import { capOf, type RoomModel, thingOf } from '../room/roomModel'
import { OBJECTS, type Thing } from '../things'

type Props = {
  model: RoomModel
  /** Taps and pointing are read differently at the piano and with something in the hand. */
  playing: boolean
  /** At the keyboard, and what to do as its caps go down and up. `slid` when the finger was already down. */
  typing: boolean
  onCap: (number: number, down: boolean, slid?: boolean) => void
  held: Thing | null
  spin: Spin
  piano: Piano
  /** `hit` tells where exactly, `near` that it was close to a thing but on none. */
  /** The view that a word on the screen leads to. The words let everything through, so that a swipe can start on them. */
  wordAt: (x: number, y: number) => string | null
  onWord: (view: string) => void
  onTap: (thing: Thing | null, hit?: Intersection, near?: boolean) => void
  /** A finger comes down on something: what to do as it moves on, in the plane of the wall behind the desk, and at null as it lets go. */
  onGrab: (thing: Thing | null, point: Vector3) => ((point: Vector3 | null) => void) | null
  /** A sideways stroke: -1 to the left, 1 to the right. `flick` when it was short, and not a push past the edge of the view. */
  onSwipe: (way: number, flick: boolean) => void
  /** Gives the shape of the mouse pointer. */
  onHover: (thing: Thing | null, hit?: Intersection, near?: boolean) => string
  onPlay: () => void
  /** Zooming further than the view allows: 1 into what is under the pointer, -1 out. Says whether that led anywhere. */
  onZoom: (way: number, thing: Thing | null) => boolean
}

const TAP = { mouse: 6, touch: 14 } // pixels a finger may drift and still be tapping
const TO_ROOM = new Vector3(0, 0, 1) // from the wall behind the desk
const NEAR = 30 // pixels around a finger in which it may have meant something
const FLICK = 350 // milliseconds; a longer stroke is looking around
const BEYOND = { mouse: 140, touch: 80 } // pixels to push on where the view ends

/** Reads taps, pointing, piano playing and turning things, before the camera sees them. */
export function Pointer(props: Props) {
  const latest = useRef(props)
  latest.current = props
  const camera = useThree((s) => s.camera)
  const canvas = useThree((s) => s.gl.domElement)
  const invalidate = useThree((s) => s.invalidate)
  const controls = useThree((s) => s.controls) as CameraControls | null

  useEffect(() => {
    const area = canvas.parentElement!
    const ray = new Raycaster()
    ray.firstHitOnly = true
    const at = new Vector2()
    const local = new Vector3()
    const sheet = new Plane()
    const fingers = new Map<number, number>() // pointer -> piano key
    const presses = new Map<number, { x: number; y: number; nowX: number; nowY: number; moved: boolean; turning: boolean; alone: boolean; since: number; beyond: number; drag: ((point: Vector3 | null) => void) | null }>()
    let pointed: PointerEvent | null = null
    /** After a tap the picture moves under a mouse that stands still: say nothing about that. */
    let still: { x: number; y: number } | null = null

    /** Nothing moves on while the wheel still rolls after a change of view. */
    let rolled = 0
    let aside = 0
    let last = 0
    let locked = false
    const atEnd = () => !controls || controls.distance > controls.maxDistance * 0.985
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const { held, onZoom } = latest.current
      if (e.timeStamp - last > 220) {
        rolled = 0
        aside = 0
        locked = false
      }
      last = e.timeStamp
      const amount = e.deltaY * (e.deltaMode ? 30 : 1)
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY)
      if (locked || held || flight.active) {
        if (flight.active) locked = true
        e.stopPropagation()
        return
      }
      if (sideways) {
        // Two fingers on a touchpad.
        e.stopPropagation()
        aside += e.deltaX * (e.deltaMode ? 30 : 1)
        if (Math.abs(aside) > 160) {
          locked = true
          latest.current.onSwipe(-Math.sign(aside), false)
        }
        return
      }
      if (Math.sign(amount) !== Math.sign(rolled)) rolled = 0
      rolled += amount
      if (rolled < 0) {
        // Closer: straight to the thing itself, when it has a view of its own.
        if (rolled < -50 && onZoom(1, look(e).thing)) locked = true
      } else if (atEnd() && rolled > 90 && onZoom(-1, null)) locked = true
      if (locked) e.stopPropagation()
    }

    /** Two fingers: how far apart they were at first. */
    let pinch = 0
    const pinching = () => {
      const [a, b] = [...presses.values()]
      const { onZoom, held } = latest.current
      if (!b || held || flight.active) return
      const apart = Math.hypot(a.nowX - b.nowX, a.nowY - b.nowY)
      if (!pinch) pinch = apart
      const middle = { clientX: (a.nowX + b.nowX) / 2, clientY: (a.nowY + b.nowY) / 2 }
      if (apart / pinch > 1.3 ? onZoom(1, look(middle).thing) : apart / pinch < 0.75 && atEnd() && onZoom(-1, null)) pinch = Infinity
    }

    const look = (e: { clientX: number; clientY: number }) => {
      const box = canvas.getBoundingClientRect()
      ray.setFromCamera(at.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera)
      const hit = ray.intersectObject(latest.current.model.root, true)[0]
      return { hit, thing: thingOf(hit?.object) ?? null }
    }

    /** The same, but a finger that just misses still finds what it meant. A mouse is only told that something is near. */
    const lookAround = (e: PointerEvent) => {
      const straight = look(e)
      const mouse = e.pointerType === 'mouse'
      const empty = (thing: Thing | null) => !thing || !!OBJECTS[thing.object].backdrop
      if (mouse ? straight.thing : !empty(straight.thing)) return { ...straight, near: false }
      let near = false
      for (const reach of [NEAR / 2, NEAR]) {
        for (let i = 0; i < 8; i++) {
          const turn = (i * Math.PI) / 4
          const found = look({ clientX: e.clientX + reach * Math.cos(turn), clientY: e.clientY + reach * Math.sin(turn) })
          if (!mouse && !empty(found.thing)) return { ...found, near: false }
          near ||= !!found.thing
          if (mouse && near) return { ...straight, near }
        }
      }
      return { ...straight, near: near && !straight.thing }
    }

    /** The key under a finger; further towards the front of the key is louder. */
    const keyAt = (e: PointerEvent) => {
      const { hit, thing } = look(e)
      if (thing?.object !== 'd_piano_keys') return null
      const { keysPlace } = latest.current.model
      const depth = (-keysPlace.middle[1] - local.copy(hit.point).z) / 0.1465 + 0.5 // 0 at the back, 1 at the front
      return { key: thing.item, strength: 0.45 + 0.4 * Math.min(1, Math.max(0, depth)) }
    }

    const caps = new Map<number, number>() // pointer -> cap of the keyboard

    const down = (e: PointerEvent) => {
      still = { x: e.clientX, y: e.clientY }
      if (e.target !== canvas || (e.pointerType === 'mouse' && e.button !== 0)) return
      const { playing, held, piano, onPlay } = latest.current
      latest.current.onHover(null)
      if (playing) {
        const hit = keyAt(e)
        if (hit) {
          e.stopPropagation() // or the camera would turn
          e.preventDefault()
          onPlay()
          fingers.set(e.pointerId, hit.key)
          piano.press(hit.key, hit.strength)
          return
        }
      }
      const { hit, thing } = look(e)
      const cap = latest.current.typing ? capOf(hit) : 0
      if (cap) {
        e.stopPropagation()
        e.preventDefault()
        caps.set(e.pointerId, cap)
        latest.current.onCap(cap, true)
        return
      }
      const drag = hit && !presses.size ? latest.current.onGrab(thing, hit.point) : null
      if (drag) sheet.setFromNormalAndCoplanarPoint(TO_ROOM, hit.point)
      if (held || drag) e.stopPropagation()
      for (const other of presses.values()) other.alone = false
      presses.set(e.pointerId, { x: e.clientX, y: e.clientY, nowX: e.clientX, nowY: e.clientY, moved: presses.size > 0, turning: !!held, alone: presses.size === 0, since: e.timeStamp, beyond: 0, drag })
    }

    const move = (e: PointerEvent) => {
      const { playing, piano, spin, held, model } = latest.current
      const old = fingers.get(e.pointerId)
      if (old !== undefined) {
        const hit = keyAt(e)
        if (hit && hit.key !== old) { // slide along the keys
          piano.release(old)
          piano.press(hit.key, hit.strength * 0.85)
          fingers.set(e.pointerId, hit.key)
        }
        return
      }
      const cap = caps.get(e.pointerId)
      if (cap !== undefined) {
        const now = capOf(look(e).hit)
        if (now && now !== cap) {
          latest.current.onCap(cap, false)
          latest.current.onCap(now, true, true)
          caps.set(e.pointerId, now)
        }
        return
      }
      const press = presses.get(e.pointerId)
      if (press) {
        if (controls && !flight.active) {
          // Pulling to the right turns the view to the left.
          const by = e.clientX - press.nowX
          const ended = by > 0 ? controls.azimuthAngle < controls.minAzimuthAngle + 0.02 : controls.azimuthAngle > controls.maxAzimuthAngle - 0.02
          if (by) press.beyond = ended ? (Math.sign(by) === Math.sign(press.beyond) ? press.beyond : 0) + by : 0
        }
        press.nowX = e.clientX
        if (press.drag && press.moved) {
          look(e)
          if (ray.ray.intersectPlane(sheet, local)) press.drag(local)
          invalidate()
        }
        press.nowY = e.clientY
        if (presses.size === 2) pinching()
        const limit = e.pointerType === 'mouse' ? TAP.mouse : TAP.touch
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > limit) press.moved = true
        if (press.turning && press.moved) {
          spin.yaw += e.movementX * 0.009
          spin.pitch = Math.min(1.2, Math.max(-1.2, spin.pitch + e.movementY * 0.009))
          invalidate()
        }
        return
      }
      if (e.pointerType !== 'mouse' || e.buttons) return
      if (e.target === canvas && !held && !flight.active) {
        // The lanyard gives way to the mouse, unless something stands in front of it.
        const box = canvas.getBoundingClientRect()
        ray.setFromCamera(at.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera)
        if (model.lanyard.brush(ray.ray, e.timeStamp, (far) => (look(e).hit?.distance ?? Infinity) > far - 0.06)) invalidate()
      }
      if (still && Math.hypot(e.clientX - still.x, e.clientY - still.y) < 4) return
      still = null
      if (e.target !== canvas) {
        latest.current.onHover(null)
        return
      }
      if (!pointed) requestAnimationFrame(() => { // once per picture is enough
        const last = pointed!
        pointed = null
        if (still) return
        const { hit, thing, near } = lookAround(last)
        const quiet = playing && thing?.object === 'd_piano_keys'
        const cursor = latest.current.onHover(quiet ? null : thing, hit, near)
        canvas.style.cursor = quiet || latest.current.wordAt(last.clientX, last.clientY) ? 'pointer' : cursor
      })
      pointed = e
    }

    const up = (e: PointerEvent) => {
      still = { x: e.clientX, y: e.clientY }
      const key = fingers.get(e.pointerId)
      if (key !== undefined) {
        fingers.delete(e.pointerId)
        if (![...fingers.values()].includes(key)) latest.current.piano.release(key)
        latest.current.piano.wake() // lifting a finger counts as a tap, touching down does not
        return
      }
      const cap = caps.get(e.pointerId)
      if (cap !== undefined) {
        caps.delete(e.pointerId)
        latest.current.onCap(cap, false)
        return
      }
      const press = presses.get(e.pointerId)
      presses.delete(e.pointerId)
      press?.drag?.(null)
      if (presses.size < 2) pinch = 0
      if (!press || e.type === 'pointercancel') return
      const { held, onTap, onSwipe, wordAt, onWord } = latest.current
      if (press.moved) {
        if (!press.alone || press.drag || flight.active) return
        const across = e.clientX - press.x
        const mouse = e.pointerType === 'mouse'
        if (press.turning) {
          // Quicker than anyone turns a thing around.
          if (!mouse && e.timeStamp - press.since < 220 && Math.abs(across) > 60 && Math.abs(across) > 2 * Math.abs(e.clientY - press.y)) onSwipe(Math.sign(across), true)
          return
        }
        const level = Math.abs(across) > 40 && Math.abs(across) > 1.4 * Math.abs(e.clientY - press.y)
        const fixed = !!controls && controls.maxAzimuthAngle - controls.minAzimuthAngle < 0.01 // nowhere to look, as when reading
        if (Math.abs(press.beyond) > (mouse ? BEYOND.mouse : BEYOND.touch) && !fixed) onSwipe(Math.sign(press.beyond), false)
        else if (level && (fixed || (!mouse && e.timeStamp - press.since < FLICK))) onSwipe(Math.sign(across), true)
        return
      }
      if (held) {
        const { hit, thing } = look(e)
        onTap(thing, hit)
      } else if (wordAt(e.clientX, e.clientY)) {
        onWord(wordAt(e.clientX, e.clientY)!)
      } else {
        const { hit, thing, near } = lookAround(e)
        onTap(thing, hit, near)
      }
    }
    const leave = () => void latest.current.onHover(null)

    area.addEventListener('pointerdown', down, true)
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', up, true)
    window.addEventListener('pointercancel', up, true)
    canvas.addEventListener('pointerleave', leave)
    area.addEventListener('wheel', wheel, { capture: true, passive: false })
    return () => {
      area.removeEventListener('pointerdown', down, true)
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('pointercancel', up, true)
      canvas.removeEventListener('pointerleave', leave)
      area.removeEventListener('wheel', wheel, true)
    }
  }, [camera, canvas, controls, invalidate])
  return null
}
