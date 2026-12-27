import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { type Camera, DirectionalLight, MathUtils, Mesh, MeshBasicMaterial, type MeshStandardMaterial, NotEqualStencilFunc, PCFShadowMap, type PerspectiveCamera, PlaneGeometry, ReplaceStencilOp, Quaternion, type Texture, TextureLoader, Vector3 } from 'three'
import { fetchDaylight, loadDaylight } from '../light/daylight'
import { GameMenu, gamesOf } from '../objects/gameMenu'
import { LightLoader, ProbeLoader } from '../light/LightLoader'
import { arrived, refine, SMALL } from './loading'
import type { Piano } from '../sound/piano'
import type { RadioState } from '../sound/radio'
import { buildRoom, type Loose, type RoomModel, type SceneList } from './roomModel'
import { HourLight, roomTime } from '../roomTime'
import { prepare, prepareRest, type Split, split } from './prepare'
import { RoomLoader, sharpen } from './RoomLoader'
import { Screensaver } from '../objects/screensaver'
import { SpeakerLights } from '../objects/speakerLights'
import { TablePicture } from '../cards/picture'
import { table } from '../cards/table'
import { inTheHand } from '../camera/views'
import { LANYARD, sameThing, type Thing } from '../things'

/** How a held book or game has been turned by hand, in radians. */
export type Spin = { yaw: number; pitch: number }

type Props = {
  base: string
  list: SceneList
  lampOn: boolean
  /** It is light outside. */
  day: boolean
  /** Daylight may be needed soon. */
  wantsDay: boolean
  /** The window is open. */
  airy: boolean
  /** How closely the clock can be seen: its second hand glides (2), ticks (1), or is out of sight (0). */
  clockSeen: number
  /** Things to light up. */
  glows: (thing: Thing) => boolean
  held: Thing | null
  /** How often someone drank from the coffee. */
  drunk: number
  spin: Spin
  piano: Piano
  /** How closely the keyboard can be seen: its lights glide (2), move now and then (1), or stand still (0). */
  boardSeen: number
  /** The game that is chosen on the monitor, or null while the console is off. */
  game: number | null
  radio: RadioState
  /** The speaker is in sight. */
  speakerSeen: boolean
  /** The visitor has the card table on the MacBook in sight, and has been there: Hermes does not start alone. */
  cardsSeen: boolean
  /** The visitor has come in, and there is time for details. */
  inside: boolean
  /** The visitor is near enough to see the screensaver. */
  watched: boolean
  onReady: (model: RoomModel) => void
}

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches
const EYES = 0.45 // how much brighter everything seems a moment after the lamp went off
const SUNNY = 1.7 // how much stronger the sun is here than in the bake
const KEY_DIP = 0.062 // radians: 9 mm at the front of the key
const smooth = (t: number, from: number, to: number) => MathUtils.smootherstep(t, from, to)
const inFront = new Vector3()
const aside = new Vector3()
const turned = new Quaternion()
const byHand = new Quaternion()
const UP = new Vector3(0, 1, 0)
const RIGHT = new Vector3(1, 0, 0)
const FRONT = new Vector3(0, 0, 1)

/** Between its place on the shelf and the visitor's hand. */
function pose({ group, rest, facing, size, pull, out, uniforms }: Loose, camera: PerspectiveCamera, spin: Spin, tip = 0, sway = 0) {
  uniforms.uHeld.value = smooth(out, 0.05, 0.5)
  if (out === 0) {
    group.position.copy(rest)
    group.quaternion.identity()
    return
  }
  const { high, away, aside: left, above } = inTheHand(size, camera.fov, camera.aspect)
  inFront.set((sway + left * high * camera.aspect) * away, above * high * away, -away).applyMatrix4(camera.matrixWorld)
  // First out of its place, then to the hand.
  aside.copy(rest).addScaledVector(pull, smooth(out, 0, 0.45))
  group.position.copy(aside).lerp(inFront, smooth(out, 0.32, 1))
  byHand.setFromAxisAngle(UP, spin.yaw).premultiply(turned.setFromAxisAngle(RIGHT, spin.pitch + tip))
  if (sway) byHand.premultiply(turned.setFromAxisAngle(FRONT, -1.6 * sway))
  turned.copy(camera.quaternion).multiply(byHand).multiply(facing)
  group.quaternion.identity().slerp(turned, smooth(out, 0.35, 0.95))
}

if (import.meta.env.DEV) Object.assign(window, { roomTime }) // for tests
const spot = new Vector3()
/** Whether some of the window is in the picture. */
function inSight(camera: Camera, [x, wide, foot, top]: SceneList['window']) {
  const seen = [-1, 0, 1].flatMap((side) => [foot, (foot + top) / 2, top].map((y) => spot.set(x, y, (side * wide) / 2).project(camera).toArray())).filter(([, , z]) => z < 1)
  return seen.some(([a]) => a > -1.1) && seen.some(([a]) => a < 1.1) && seen.some(([, b]) => b > -1.1) && seen.some(([, b]) => b < 1.1)
}

export function RoomScene({ base, list, lampOn, day, wantsDay, airy, clockSeen, glows, held, drunk, spin, piano, boardSeen, game, radio, speakerSeen, cardsSeen, inside, watched, onReady }: Props) {
  const baked = useMemo(() => Object.keys(list.objects).filter((o) => list.objects[o].baked), [list])
  const captures = useMemo(() => Object.keys(list.captures), [list])
  const lightUrls = useMemo(() => baked.map((o) => `${base}light/${o}.small.webp`), [base, baked])
  const probeUrls = useMemo(() => captures.map((p) => `${base}light/probe_${p}.webp`), [base, captures])
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  // Together, so that none waits for another.
  useLoader.preload(ProbeLoader, probeUrls)
  useLoader.preload(LightLoader, lightUrls)
  if (roomTime.light) fetchDaylight(base, baked, captures).catch(() => {}) // tried again later
  const { scene, asset } = useLoader(RoomLoader, `${base}models/room.bin`, undefined, ({ loaded, total }) => arrived({ model: loaded / (total || 4e6) }))
  const lights = useLoader(LightLoader, lightUrls)
  const panoramas = useLoader(ProbeLoader, probeUrls)
  const model = useMemo(() => buildRoom({ gl, list, scene, baked, lights, captures, panoramas, onChange: invalidate }), [baked, captures, gl, invalidate, lights, list, panoramas, scene])

  // The sun, and the shadows it throws into the room. Only the window lets it in.
  const sun = useMemo(() => {
    const light = new DirectionalLight(0xffffff, 0)
    const { camera, mapSize } = light.shadow
    Object.assign(camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 0.2, far: 5.5 })
    mapSize.set(640, 640) // no finer than the soft edge of a shadow after two metres
    light.castShadow = true
    light.shadow.bias = -0.0006
    light.shadow.normalBias = 0.010
    light.shadow.radius = 3.5
    const [x, , foot, top] = list.window
    light.target.position.set(x - 0.1, (foot + top) / 2, 0)
    return light
  }, [list])
  useMemo(() => {
    Object.assign(gl.shadowMap, { enabled: true, type: PCFShadowMap, autoUpdate: false, needsUpdate: true })
  }, [gl])

  // The light only changes once all of it is here. By day the room waits for that.
  const [dayHere, setDayHere] = useState(false)
  const first = useRef(true)
  // The graphics card gets ready in the background, before the room is drawn once.
  // Otherwise the page would stand still for seconds.
  const [prepared, setPrepared] = useState(false)
  const parts = useRef<Split>(undefined)
  const rest = useRef<Promise<void>>(undefined)
  const get = useThree((s) => s.get)
  useLayoutEffect(() => {
    model.root.visible = prepared
    if (prepared) return
    let stopped = false
    model.root.visible = false
    parts.current = split(model.root, get().camera)
    arrived({ preparing: true })
    const go = () => void (!stopped && setPrepared(true))
    // Once the line on the page is on its way, as this holds up everything else.
    const timer = setTimeout(() => {
      model.root.visible = true
      const ready = prepare(gl, get().scene, get().camera, parts.current!.seen)
      model.root.visible = false
      ready.then(go, go)
    }, 50)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [get, gl, model, prepared])
  useEffect(() => {
    if (first.current && !prepared) {
      if (day) loadDaylight(model.daylight, gl, base, invalidate, new Set(parts.current!.seen.map(({ material }) => (material as MeshStandardMaterial).lightMap))).catch(() => {}) // meanwhile
      return
    }
    if (dayHere || !(day || wantsDay)) {
      if (first.current) onReady(model)
      first.current = false
      return
    }
    let stopped = false
    const go = () => {
      if (stopped) return
      if (first.current) onReady(model)
      first.current = false
    }
    if (!day) go()
    loadDaylight(model.daylight, gl, base, invalidate).then(() => {
      if (stopped) return
      if (first.current) here.current = 1 // no change to be seen
      setDayHere(true)
      go()
    }, go)
    return () => {
      stopped = true
    }
  }, [base, day, dayHere, gl, invalidate, model, onReady, prepared, wantsDay])
  useEffect(() => {
    const again = () => void (!document.hidden && invalidate())
    const timer = setInterval(again, clockSeen === 2 && !CALM ? 100 : clockSeen ? 1000 : 15_000)
    const stop = roomTime.watch(invalidate)
    return () => {
      clearInterval(timer)
      stop()
    }
  }, [clockSeen, invalidate])
  const menu = useMemo(() => new GameMenu(model, gamesOf(list.items.d_games)), [list, model])
  useEffect(() => {
    if (game !== null) menu.selected = game
    menu.turn(game !== null)
    model.menu = menu
    invalidate()
  }, [game, invalidate, menu, model])
  // The monitor shows its desktop, as it opens for the visitor.
  useEffect(() => {
    let old: Texture | undefined
    let stopped = false
    new TextureLoader().loadAsync(`${base}screens/desktop-${day ? 'day' : 'night'}.webp`).then((picture) => {
      if (stopped) return picture.dispose()
      menu.rest((old = picture))
      invalidate()
    }, () => {}) // then the picture from the model stays
    return () => {
      stopped = true
      setTimeout(() => old?.dispose(), 5000) // once the next one is there
    }
  }, [base, day, invalidate, menu])
  // The MacBook shows the card table, as the visitor left it, and Hermes at work.
  const cards = useMemo(() => new TablePicture(model), [model])
  useEffect(() => {
    let lettering = false
    cards.show()
    const look = () => cards.draw(day, lettering) && invalidate()
    look()
    void Promise.all([400, 600].map((weight) => document.fonts.load(`${weight} 20px "Schibsted Grotesk Variable"`))).then(() => {
      lettering = true
      look()
    }, () => {})
    return table.watch(look)
  }, [cards, day, invalidate])
  useEffect(() => {
    table.awake(cardsSeen)
    return () => table.awake(false)
  }, [cardsSeen])
  const onSpeaker = useMemo(() => new SpeakerLights(model.speakerTop, CALM), [model])
  useEffect(() => {
    onSpeaker.set(radio)
    invalidate()
    if (CALM || !speakerSeen || (radio !== 'on' && radio !== 'tuning')) return
    const timer = setInterval(() => !document.hidden && invalidate(), 1000 / 30)
    return () => clearInterval(timer)
  }, [invalidate, onSpeaker, radio, speakerSeen])
  // The laptop below it is resting.
  const [saver, setSaver] = useState<Screensaver>()
  useEffect(() => {
    Screensaver.load(`${base}screens/screensaver.bin`, model).then((it) => {
      model.saver = it
      setSaver(it)
      invalidate()
    }, () => {}) // the same
  }, [base, invalidate, model])
  useEffect(() => {
    if (!saver || CALM) return
    const timer = setInterval(() => !document.hidden && saver.step(watched) && invalidate(), 1000 / saver.fps)
    return () => clearInterval(timer)
  }, [invalidate, saver, watched])
  useEffect(() => {
    model.board.onChange = invalidate
    invalidate()
    if (CALM || boardSeen !== 1) return
    const timer = setInterval(() => !document.hidden && invalidate(), 1000 / 20)
    return () => clearInterval(timer)
  }, [boardSeen, invalidate, model])
  useEffect(() => {
    if (inside) rest.current ??= prepareRest(gl, get().scene, get().camera, parts.current!, invalidate)
  }, [get, gl, inside, invalidate])
  const sharp = useRef(false)
  useEffect(() => {
    if (!inside || sharp.current) return
    let stopped = false
    const { extras } = asset as { extras?: { sharp?: string[] } }
    void rest.current!.then(() => sharpen(model.root, extras?.sharp ?? [], base, () => stopped, invalidate)).then(() => (sharp.current = !stopped))
    return () => {
      stopped = true
    }
  }, [asset, base, inside, invalidate, model])
  useEffect(() => {
    if (SMALL || !inside) return
    let stopped = false
    const start = setTimeout(() => void rest.current!.then(() => refine(lightUrls.map((url) => url.replace('.small', '')), lights, () => stopped, invalidate)), 1500)
    return () => {
      stopped = true
      clearTimeout(start)
    }
  }, [inside, lights, lightUrls, invalidate])
  useEffect(() => invalidate(), [airy, lampOn, day, dayHere, model, glows, held, drunk, invalidate])
  useEffect(() => {
    piano.onKeys = invalidate
    return () => {
      piano.onKeys = undefined
    }
  }, [piano, invalidate])

  const dim = useMemo(() => {
    const sheet = new Mesh(new PlaneGeometry(), new MeshBasicMaterial({ color: 0x07080b, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }))
    Object.assign(sheet.material, { stencilWrite: true, stencilWriteMask: 0, stencilFunc: NotEqualStencilFunc, stencilRef: 1 }) // not over what is in the hand
    sheet.raycast = () => {}
    sheet.visible = false
    return sheet
  }, [])
  const here = useRef(0) // the daylight, from 0 to 1
  const hour = useMemo(() => new HourLight(), [])
  const shadowed = useRef({ way: new Vector3(), moved: true })
  const shaking = useRef({ yaw: 0, sway: 0 })
  useFrame(({ camera }, delta) => {
    const step = Math.min(delta, 0.05) // the first frame after a pause is long
    let moving = false
    /** Ease a value to its goal, and ask for another frame until it is there. */
    const ease = (now: number, goal: number, speed: number) => {
      if (Math.abs(now - goal) < 0.002) return goal
      moving = true
      return now + (goal - now) * Math.min(1, step * speed)
    }
    const lamp = model.lampUniforms.uLamp
    lamp.value = ease(lamp.value, lampOn ? 1 : 0, 9)
    // The window, and the wind in the curtains as long as those can be seen.
    const { breeze } = model
    breeze.open = airy
    const { moves, sash } = breeze.step(step, CALM)
    if (sash) shadowed.current.moved = true
    model.sash!.rotation.z = -breeze.swing
    model.lever!.rotation.x = breeze.lever
    if (moves && (sash || airy !== breeze.uniforms.uWind.value > 0 || inSight(camera, list.window))) moving = true
    // The hour: the hands of the clock, and the light.
    if (roomTime.step()) moving = true
    const { minutes } = roomTime
    const seconds = (minutes * 60) % 60
    const turns = [minutes / 720, minutes / 60, (CALM || clockSeen < 2 ? Math.floor(seconds) : seconds) / 60]
    model.hands.forEach((hand, i) => {
      hand.rotation.z = -2 * Math.PI * turns[i]
      hand.userData.shade?.rotation.copy(hand.rotation)
    })
    const { hour: light } = model.daylight
    here.current = ease(here.current, dayHere ? 1 : 0, 3.2)
    const part = here.current
    hour.set(roomTime.sun, list.sun)
    light.uSky.value.copy(hour.sky).multiplyScalar(part)
    light.uSunLow.value.copy(hour.sun).multiplyScalar(SUNNY * part * hour.low)
    light.uSunHigh.value.copy(hour.sun).multiplyScalar(SUNNY * part * hour.high)
    light.uSunWay.value.copy(hour.way)
    light.uOutTop.value.copy(hour.top).multiplyScalar(part)
    light.uOutHorizon.value.copy(hour.horizon).multiplyScalar(part)
    light.uOutGround.value.copy(hour.ground).multiplyScalar(part)
    light.uOutNight.value = MathUtils.lerp(1, hour.night, part)
    light.uIndoors.value = MathUtils.lerp(1, hour.indoors, part)
    const bright = Math.min(1, hour.sky.y * part)
    light.uDay.value = bright
    sun.color.setRGB(hour.sun.x, hour.sun.y, hour.sun.z)
    sun.intensity = SUNNY * list.sun.strength * part
    if (sun.intensity && hour.sun.x > 0 && (shadowed.current.moved || shadowed.current.way.distanceTo(hour.way) > 0.0012)) {
      shadowed.current.way.copy(hour.way)
      shadowed.current.moved = false
      sun.position.copy(sun.target.position).addScaledVector(hour.way, 1.6)
      gl.shadowMap.needsUpdate = true
    }
    // Eyes get used to the dark.
    gl.toneMappingExposure = 1 + EYES * (1 - lamp.value) * (1 - bright) * light.uIndoors.value
    if (model.bulb) model.bulb.material.emissiveIntensity = model.bulb.strength * lamp.value
    // A pin in the hand is hard to make out in front of the others, so those step back.
    const pinned = held?.object === 'd_pins'
    const glowOf = (thing: Thing) => (held?.object === 'd_cup' && sameThing(thing, held) ? 0.7 : pinned && sameThing(thing, held) ? 1.2 : pinned && /^d_(pins|rack)$/.test(thing.object) ? -1.6 : glows(thing) ? 1 : 0)
    for (const { thing, uniforms } of model.touch) uniforms.uGlow.value = ease(uniforms.uGlow.value, glowOf(thing), 12)
    // The cup tips towards the visitor while they drink.
    const { coffee } = model
    const left = drunk - coffee.drunk
    if (left) {
      coffee.drunk = Math.abs(left) < 0.01 ? drunk : coffee.drunk + Math.sign(left) * Math.min(Math.abs(left), step * (left > 0 ? 0.9 : 5))
      moving = true
    }
    // Dragging the cup quickly also swings it from side to side.
    const shake = shaking.current
    const pull = held?.object === 'd_cup' && !CALM && step > 0 ? MathUtils.clamp(((spin.yaw - shake.yaw) / step) * 0.035, -0.22, 0.22) : 0
    shake.yaw = spin.yaw
    shake.sway = ease(shake.sway, pull, 11)
    const tip = left > 0 && !CALM ? 0.5 * Math.sin(Math.PI * (coffee.drunk % 1)) : 0
    for (const loose of model.loose) {
      const goal = sameThing(loose.thing, held) ? 1 : 0
      if (loose.out !== goal) {
        shadowed.current.moved = true
        loose.out = MathUtils.clamp(loose.out + Math.sign(goal - loose.out) * (step / 0.85), 0, 1)
        moving = true
      } else if (goal === 0) continue
      loose.group.traverse((o) => {
        if (o instanceof Mesh) Object.assign(o.material, { stencilWrite: loose.out > 0, stencilRef: 1, stencilZPass: ReplaceStencilOp })
      })
      if (loose.thing.object === 'd_cup') pose(loose, camera as PerspectiveCamera, spin, tip, shake.sway)
      else pose(loose, camera as PerspectiveCamera, spin)
    }
    // The room behind it steps back.
    const front = model.loose.reduce((a, b) => (b.out > a.out ? b : a))
    dim.visible = front.out > 0
    if (dim.visible) {
      const { away, high } = inTheHand(front.size, (camera as PerspectiveCamera).fov, (camera as PerspectiveCamera).aspect)
      const far = away * 1.25 + 0.04
      dim.position.set(0, 0, -far).applyMatrix4(camera.matrixWorld)
      dim.quaternion.copy(camera.quaternion)
      dim.scale.set(1.2 * high * far * (camera as PerspectiveCamera).aspect, 1.2 * high * far, 1)
      dim.material.opacity = 0.66 * smooth(front.out, 0.2, 1)
    }
    const badge = model.loose.find(({ thing }) => sameThing(thing, LANYARD))!
    if (model.lanyard.moves(step, badge.out)) moving = shadowed.current.moved = true
    if (model.lanyard.bent) model.lanyardShadow.follow()
    model.lanyardShadow.light(light, lamp.value, badge.uniforms.uHeld.value)
    const cup = model.loose.find(({ thing }) => thing.object === 'd_cup')!
    if (coffee.step(step, cup.group)) moving = true
    for (let key = 1; key <= 88; key++) {
      const now = model.keys[key].rotation
      const goal = piano.down.has(key) ? -KEY_DIP : 0
      if (now.x !== goal) now.x = Math.abs(now.x - goal) < 0.0005 ? goal : now.x + (goal - now.x) * Math.min(1, step * (goal ? 60 : 28))
      if (now.x !== goal) moving = true
    }
    if (menu.step(step)) moving = true
    if (onSpeaker.step(step)) moving = true
    if (model.board.step(step, boardSeen === 2) && boardSeen) moving = true
    if (moving) invalidate()
  })

  return (
    <>
      <primitive object={model.root} />
      <primitive object={sun} />
      <primitive object={sun.target} />
      <primitive object={dim} />
      <primitive object={onSpeaker.mesh} />
    </>
  )
}
