import { CameraControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { PerspectiveCamera, Vector3 } from 'three'
import { firstMove, Flight, flight, LOOK, poseAt, poseFor, targetOf } from './flight'
import { type Point, toThree, type ViewSpec } from './views'

const WALL = 0.12 // metres to stay away from it
const at = new Vector3()
const to = new Vector3()

type Props = {
  spec: ViewSpec
  /** Changes when the camera should return to the view, wherever it was dragged. */
  again: string
  /** The room is there to be seen. */
  ready: boolean
  /** Width, depth and height. */
  room: Point
  /** It has reached the view. */
  onArrive?: () => void
}

/** Flies from view to view, and lets the visitor look around once there. */
export function Camera({ spec, again, ready, room, onArrive }: Props) {
  const controls = useRef<CameraControls>(null)
  const moving = useRef<Flight>(undefined)
  const settled = useRef(false)
  const canvas = useThree((s) => s.gl.domElement)
  const invalidate = useThree((s) => s.invalidate)
  const { camera, scene } = useThree()
  if (import.meta.env.DEV) Object.assign(window, { tour: { camera, scene, controls } }) // for tests

  /** How far one may look around from here. */
  const limit = (c: CameraControls, free: boolean) => {
    const { from, to, turn, still } = spec
    const away = Math.hypot(...from.map((n, i) => n - to[i]))
    const polar = Math.acos((from[2] - to[2]) / away)
    c.minAzimuthAngle = free ? -Infinity : turn[0]
    c.maxAzimuthAngle = free ? Infinity : turn[1]
    c.minPolarAngle = free ? 0 : still ? polar : Math.max(0.35, polar - 0.5)
    c.maxPolarAngle = free ? Math.PI : still ? polar : Math.max(1.62, polar)
    c.minDistance = free ? 0.01 : still ? away * 0.4 : Math.min(0.45, away * 0.7)
    c.maxDistance = free ? Infinity : away * 1.06
  }

  useEffect(() => {
    const c = controls.current
    if (!c || !(c.camera instanceof PerspectiveCamera)) return
    const goal = poseFor(spec)
    limit(c, true)
    c.enabled = false
    flight.active = true
    if (!settled.current) {
      const move = firstMove(goal)
      if (ready) {
        settled.current = true
        moving.current = move
      } else {
        const { pose } = move.now()
        void c.setLookAt(pose[0], pose[1], pose[2], ...targetOf(pose), false)
        c.camera.fov = pose[LOOK.fov]
        c.camera.updateProjectionMatrix()
      }
    } else {
      void c.setFocalOffset(0, 0, 0, true)
      c.getTarget(to)
      // `to` itself, as the camera may stand a little aside of it.
      c.getPosition(at)
      moving.current = new Flight(poseAt([at.x, at.y, at.z], [to.x, to.y, to.z], c.camera.fov), goal, moving.current)
    }
    invalidate()
  }, [spec, again, ready, invalidate])

  // Before the controls place the camera in the same frame.
  useFrame(({ camera }, delta) => {
    const c = controls.current
    if (!c || !moving.current || !(camera instanceof PerspectiveCamera)) return
    const { pose, done } = moving.current.step(Math.min(delta, 0.04))
    void c.setLookAt(pose[0], pose[1], pose[2], ...targetOf(pose), false)
    camera.fov = pose[LOOK.fov]
    camera.updateProjectionMatrix()
    if (done) {
      moving.current = undefined
      limit(c, false)
      c.enabled = true
      flight.active = false
      void c.setLookAt(...toThree(spec.from), ...toThree(spec.to), false)
      onArrive?.()
    }
    invalidate()
  }, -2)

  // After the controls: never through a wall. Where one is in the way, come closer to what is looked at.
  useFrame(({ camera }) => {
    const c = controls.current
    if (!c) return
    c.getTarget(to, false)
    const { x, y, z } = camera.position
    let part = 1
    for (const [now, goal, low, high] of [
      [x, to.x, -room[0] / 2 + WALL, room[0] / 2 - WALL],
      [y, to.y, 0.3, room[2] - WALL],
      [z, to.z, -room[1] / 2 + WALL, room[1] / 2 - WALL],
    ]) {
      const end = now < low ? low : now > high ? high : now
      if (end !== now) part = Math.min(part, Math.max(0.05, (end - goal) / (now - goal)))
    }
    if (part === 1) return
    camera.position.lerp(to, 1 - part)
    camera.updateMatrixWorld()
  }, -0.5)

  // A mouse that moves shifts the view a little, which gives it depth.
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const move = (e: PointerEvent) => {
      const c = controls.current
      if (e.pointerType !== 'mouse' || e.buttons || !c || flight.active || spec.still) return
      const shift = 0.022 * Math.min(1.4, c.distance)
      void c.setFocalOffset((e.clientX / innerWidth - 0.5) * 2 * shift, (e.clientY / innerHeight - 0.5) * 1.2 * shift, 0, true)
    }
    addEventListener('pointermove', move)
    return () => removeEventListener('pointermove', move)
  }, [canvas, spec])

  return <CameraControls ref={controls} makeDefault smoothTime={0.28} />
}
