import { useFrame } from '@react-three/fiber'
import { type RefObject, useEffect, useRef } from 'react'
import { Box3, Matrix4, Mesh, type PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three'
import { flight } from '../camera/flight'
import { type RoomModel, thingOf } from '../room/roomModel'
import { pathOf, sameThing, type Thing, viewOf } from '../things'
import type { Point } from '../camera/views'

type Props = {
  model: RoomModel
  /** Holds a dot for each of the anchors. */
  overlay: RefObject<HTMLDivElement | null>
  /** Places to try until one is in sight. */
  anchors: { view: string; places: Point[] }[]
  /** The words above the monitor, and where they hang. */
  sign: RefObject<HTMLElement | null>
  signAt: Point
  /** The words over one thing. */
  label: RefObject<HTMLElement | null>
  labelled: Thing | null
}

const FIRST = 3200 // milliseconds the dots stay after arriving
const AGAIN = 4000 // without a move until the dots come back
const EDGE = 12 // pixels
const ray = new Raycaster()
ray.firstHitOnly = true
const point = new Vector3()
const screen = new Vector2()
const box = new Box3()
const part = new Box3()

/** The corners of what is seen of a thing, as x and y on the screen: left, right, top. */
function edgesOf(model: RoomModel, thing: Thing, camera: PerspectiveCamera, width: number, height: number) {
  box.makeEmpty()
  model.root.traverse((o) => {
    if (o instanceof Mesh && o.geometry.boundingBox && sameThing(thingOf(o) ?? null, thing)) box.union(part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))
  })
  if (box.isEmpty()) return null
  const edges = { left: Infinity, right: -Infinity, top: Infinity }
  for (let i = 0; i < 8; i++) {
    point.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera)
    if (point.z > 1) continue
    const x = ((point.x + 1) / 2) * width
    edges.left = Math.min(edges.left, x)
    edges.right = Math.max(edges.right, x)
    edges.top = Math.min(edges.top, ((1 - point.y) / 2) * height)
  }
  return edges.left < edges.right ? edges : null
}

/**
 * Keeps small words on the things they belong to. Those that lead somewhere only have a dot, which
 * goes as soon as someone starts to look around, and comes back when nothing happens for a while.
 */
export function Tags({ model, overlay, anchors, sign, signAt, label, labelled }: Props) {
  const before = useRef({ camera: new Matrix4(), anchors, sign: sign.current, labelled, active: true })
  const arrived = useRef(0)

  useEffect(() => {
    let timer = 0
    const quiet = (on: boolean) => overlay.current?.classList.toggle('quiet', on)
    const busy = () => {
      if (performance.now() - arrived.current < FIRST) return
      quiet(true)
      clearTimeout(timer)
      timer = window.setTimeout(quiet, AGAIN, false)
    }
    const events = ['pointermove', 'pointerdown', 'wheel', 'keydown'] as const
    for (const name of events) addEventListener(name, busy, { capture: true, passive: true })
    return () => {
      clearTimeout(timer)
      for (const name of events) removeEventListener(name, busy, true)
    }
  }, [overlay])

  useFrame(({ camera, size }) => {
    const old = before.current
    if (!overlay.current || (old.camera.equals(camera.matrixWorld) && old.anchors === anchors && old.sign === sign.current && old.labelled === labelled && old.active === flight.active)) return
    if (old.anchors !== anchors || flight.active) {
      arrived.current = performance.now()
      overlay.current.classList.remove('quiet')
    }
    old.camera.copy(camera.matrixWorld)
    old.anchors = anchors
    old.sign = sign.current
    old.labelled = labelled
    old.active = flight.active
    overlay.current.classList.toggle('away', flight.active)
    sign.current?.classList.toggle('away', flight.active)
    label.current?.classList.toggle('away', flight.active)
    if (flight.active) return
    const onScreen = () => [((point.x + 1) / 2) * size.width, ((1 - point.y) / 2) * size.height]
    /** Not over the edge of the screen. */
    const inside = (x: number, wide: number) => Math.max(EDGE + wide / 2, Math.min(size.width - EDGE - wide / 2, x))
    if (sign.current) {
      point.set(...signAt).project(camera as PerspectiveCamera)
      const inSight = point.z < 1 && Math.abs(point.x) < 1.05 && Math.abs(point.y) < 1
      sign.current.hidden = !inSight
      const [x, y] = onScreen()
      if (inSight) sign.current.style.translate = `calc(${inside(x, sign.current.offsetWidth)}px - 50%) calc(${y}px - 100%)`
    }
    if (label.current && labelled) {
      const edges = edgesOf(model, labelled, camera as PerspectiveCamera, size.width, size.height)
      if (edges) {
        const x = (Math.max(0, edges.left) + Math.min(size.width, edges.right)) / 2
        const y = Math.max(EDGE, Math.min(size.height - 60, edges.top - label.current.offsetHeight - 8))
        label.current.style.translate = `calc(${inside(x, label.current.offsetWidth)}px - 50%) ${y}px`
      }
    }
    anchors.forEach(({ view, places }, i) => {
      const tag = overlay.current!.children[i] as HTMLElement | undefined
      if (!tag) return
      const found = places.findIndex((at) => {
        point.set(...at).project(camera)
        if (point.z > 1 || Math.abs(point.x) > 0.95 || Math.abs(point.y) > 0.92) return false
        ray.setFromCamera(screen.set(point.x, point.y), camera)
        const thing = thingOf(ray.intersectObject(model.root, true)[0]?.object)
        return !!thing && pathOf(viewOf(thing)).includes(view)
      })
      tag.hidden = found < 0
      if (tag.hidden) return
      const [x, y] = onScreen()
      tag.style.translate = `${x}px ${y}px`
    })
  })
  return null
}
