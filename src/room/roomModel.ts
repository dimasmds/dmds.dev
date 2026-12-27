import {
  Box3, BufferAttribute, type DataTexture, Group, Matrix3, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Object3D, PMREMGenerator, Quaternion, type Texture, Vector3, Vector4, type WebGLRenderer,
  SRGBColorSpace,
  type Intersection,
} from 'three'
import { Keyboard } from '../objects/keyboard'
import { applyBake, type Drink, type Layers, type LampUniforms, type Probe, type Spot, type TouchUniforms } from '../light/bakedMaterial'
import { Breeze } from '../objects/breeze'
import { Coffee, surfaceOf, wallAbove } from '../objects/coffee'
import { type Daylight, hourUniforms, layOut } from '../light/daylight'
import type { GameMenu } from '../objects/gameMenu'
import { Lanyard } from '../objects/lanyard'
import { LanyardShadow } from '../objects/lanyardShadow'
import type { Screensaver } from '../objects/screensaver'
import { makePickable, placeAround, splitItems } from './items'
import { type Item, LANYARD, OBJECTS, sameThing, SPEAKER, type Thing, viewOf } from '../things'
import { type Glass, type KeysPlace, type Point, toThree, type ViewSpec } from '../camera/views'

/** Written by blender/realism.py next to the light maps, so the two always match. */
export type SceneList = {
  objects: Record<string, { reflects: string; baked: boolean }>
  captures: Record<string, Point>
  /** Width, depth and height, with the middle of the floor at 0, 0, 0. */
  room: Point
  lamp: Point
  views: Record<string, ViewSpec>
  items: Record<string, Item[]>
  /** How high it is, where its front edge is, and where its light map shows it without the things on it. */
  desk: { high: number; front: number; patches: { object: string; item: number; box: [number, number, number, number]; map: [Point, Point] }[] }
  /** The middle of its underside, and how far it leans, in degrees. */
  keyboard: { place: Point; tilt: number }
  /** The middle of its back, on the wall. */
  clock: Point
  /** The x of its wall, its width, its foot and its top. */
  window: [number, number, number, number]
  /** What its opening part and the lever on that turn around. */
  sash: { hinge: Point; lever: Point }
  /** How strong it is, which way its light goes, and the heights of it that were baked, in degrees. */
  sun: { strength: number; way: number; low: number; high: number }
  /** The middle of the lower edge of the music on the piano. */
  music: { middle: Point; front: Point; up: Point }
}

/** A book, game or such that can be taken off its place. */
export type Loose = {
  thing: Thing
  group: Group
  uniforms: TouchUniforms
  rest: Vector3
  /** Turns its front to +z and its top to +y. */
  facing: Quaternion
  /** Width and height of the front. */
  size: [number, number]
  /** The way it leaves its place: out from between its neighbours, or up. */
  pull: Vector3
  /** 0 in its place, 1 in the hand. */
  out: number
}

export type RoomModel = {
  root: Group
  lampUniforms: LampUniforms
  daylight: Daylight
  bulb?: { material: MeshStandardMaterial; strength: number }
  /** The door and the wall around it: away while the visitor stands outside. */
  /** Everything that lights up when pointed at. */
  touch: { thing: Thing; uniforms: TouchUniforms }[]
  loose: Loose[]
  /** In the cup. */
  coffee: Coffee
  /** One group per piano key, turning around its far end. Index 0 is empty. */
  keys: Group[]
  keysPlace: KeysPlace
  /** Of the monitor. */
  glass: Glass
  /** The same of the MacBook. */
  macGlass: Glass
  /** At the window. */
  breeze: Breeze
  board: Keyboard
  /** On the rack with the pins. */
  lanyard: Lanyard
  lanyardShadow: LanyardShadow
  sash?: Group
  lever?: Group
  /** Of the clock: hours, minutes and seconds, all pointing at twelve when not turned. */
  hands: Group[]
  /** On the monitor. */
  menu?: GameMenu
  saver?: Screensaver
  /** The middle of the top of the speaker on the piano. */
  speakerTop: Vector3
  /** The closed book on the piano. */
  book: { group: Group; uniforms: TouchUniforms; cover: Texture | null }
}

const CLOCK = 'd_clock'
const WINDOW = 'd_window'
const CUP = 'd_cup'
const LOOSE = ['d_books', 'd_games', 'd_reading', 'd_pins', CUP]
const DESK = 'd_desk'
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches
const KEYS = 'd_piano_keys'
const BOARD = 'd_keyboard' // stays in one piece: its shader moves the keys

const BOOK = { object: 'd_piano_things', item: 3 }
const SPEAKER_HIGH = 0.135 // metres, as in piano_things.py
const touchOff = (): TouchUniforms => ({ uGlow: { value: 0 }, uHeld: { value: 0 } })

/** The number of the keycap that was hit, or 0. */
export function capOf(hit: Intersection | undefined) {
  if (thingOf(hit?.object)?.object !== BOARD || !hit!.face) return 0
  return Math.round((hit!.object as Mesh).geometry.getAttribute('_item')?.getX(hit!.face.a) ?? 0)
}

/** What a mesh belongs to, or undefined for walls and such. */
export const thingOf = (o: Object3D | null | undefined) => o?.userData.thing as Thing | undefined

type Parts = { gl: WebGLRenderer; list: SceneList; scene: Group; baked: string[]; lights: DataTexture[][]; captures: string[]; panoramas: DataTexture[][]; onChange: () => void }

export function buildRoom({ gl, list, scene, baked, lights, captures, panoramas, onChange }: Parts): RoomModel {
  const pmrem = new PMREMGenerator(gl)
  const probes = Object.fromEntries(captures.map((name, i): [string, Probe] => [name, {
    lamp: pmrem.fromEquirectangular(panoramas[i][0]).texture,
    room: pmrem.fromEquirectangular(panoramas[i][1]).texture,
  }]))
  pmrem.dispose()

  const layersOf = (name: string): Layers | null => {
    const i = baked.indexOf(name)
    if (i < 0) return null
    const [lamp, bounce, room] = lights[i].map(layOut)
    return { lamp, bounce, room }
  }

  const [w, d, h] = list.room
  const [windowX, windowWide, windowFoot, windowTop] = list.window
  const window = new Vector4(windowX, windowWide / 2, windowFoot, windowTop)
  const walls = { min: new Vector3(-w / 2, 0, -d / 2), max: new Vector3(w / 2, h, d / 2) }
  const daylight: Daylight = {
    hour: hourUniforms(),
    maps: Object.fromEntries(baked.map((name, i) => [name, { value: lights[i][2] }])),
    suns: Object.fromEntries(baked.map((name, i) => [name, [{ value: lights[i][2] }, { value: lights[i][2] }]])),
    probes: Object.fromEntries(captures.map((name) => [name, { value: probes[name].room }])),
    outside: { value: null },
  }
  const lampUniforms: LampUniforms = { ...daylight.hour, uLamp: { value: 1 }, uLampPosition: { value: new Vector3(...toThree(list.lamp)) } }
  const model: RoomModel = { root: scene.clone(true), lampUniforms, daylight, touch: [], loose: [], coffee: undefined!, lanyard: undefined!, lanyardShadow: undefined!, breeze: new Breeze(), board: new Keyboard(list.keyboard, list.desk), hands: [], keys: [], keysPlace: { middle: [0, 0, 0], width: 1 }, glass: { middle: [0, 0, 0], front: [0, -1, 0], size: [1, 1] }, macGlass: { middle: [0, 0, 0], front: [0, -1, 0], size: [1, 1] }, speakerTop: new Vector3(), book: { group: new Group(), uniforms: touchOff(), cover: null } }
  const names = Object.keys(list.objects).sort((a, b) => b.length - a.length)

  const meshes: { mesh: Mesh; owner: string }[] = []
  model.root.updateMatrixWorld(true)
  model.root.traverse((o) => {
    if (!(o instanceof Mesh)) return
    let owner = o.name
    for (let p = o.parent; p && !owner.startsWith('d_'); p = p.parent) owner = p.name
    meshes.push({ mesh: o, owner })
  })

  /** Uniforms are shared by everything with the same number, so that it lights up as one. */
  const touchOf = (object: string, item: number) => {
    let entry = model.touch.find((t) => t.thing.object === object && t.thing.item === item)
    if (!entry) {
      entry = { thing: { object, item }, uniforms: touchOff() }
      if (object in OBJECTS) model.touch.push(entry) // walls and such are not
    }
    return entry
  }

  /** The desk below things that can be picked up. */
  const spots = list.desk.patches.map(({ object, item, box: [x0, y0, x1, y1], map: [[a, b, c], [d, e, f]] }): Spot => ({
    box: new Vector4(x0, -y1, x1, -y0), map: new Matrix3().set(a, -b, c, d, -e, f, 0, 0, 1), gone: touchOf(object, item).uniforms.uHeld,
  }))
  const cup = list.items[CUP][0]
  model.coffee = new Coffee(cup, CALM)
  let aboveMaterial: MeshStandardMaterial | undefined

  const groups = new Map<string, Group>()
  for (const { mesh, owner } of meshes) {
    const source = mesh.material as MeshStandardMaterial
    if (owner.startsWith('d_bulb')) {
      const material = source.clone()
      mesh.material = material
      mesh.userData.thing = { object: 'd_bulb', item: 0 }
      model.bulb = { material, strength: material.emissiveIntensity }
      continue
    }
    const name = names.find((n) => owner.startsWith(n))!
    for (const map of [source.map, source.normalMap, source.roughnessMap, source.emissiveMap]) {
      if (map) map.anisotropy = gl.capabilities.getMaxAnisotropy()
    }
    // Glass and the picture of the view let the sun through.
    mesh.castShadow = !source.transparent && source.name !== 'window_night'
    mesh.receiveShadow = true
    const { reflects } = list.objects[name]
    const bake = (uniforms: TouchUniforms, drink?: Drink) => applyBake(source, { ...lampUniforms, ...uniforms }, {
      layers: layersOf(name),
      probe: probes[reflects],
      probePosition: new Vector3(...toThree(list.captures[reflects])),
      room: walls,
      window,
      sheltered: name === DESK,
      loose: LOOSE.includes(name) && name !== CUP,
      gives: /chair|shelf|books|games|headphones|lamp/.test(name),
      spots: name === DESK ? spots : undefined,
      high: list.desk.high,
      drink,
      breeze: name === 'd_curtain' ? model.breeze : undefined,
      board: name === BOARD ? model.board.uniforms : undefined,
      day: { map: daylight.maps[name], suns: daylight.suns[name], env: daylight.probes[reflects], outside: source.name === 'window_night' ? daylight.outside : undefined },
    })

    if (!mesh.geometry.getAttribute('_item') || name === BOARD) {
      const { thing, uniforms } = touchOf(name, 0)
      mesh.material = bake(uniforms)
      if (name in OBJECTS) mesh.userData.thing = thing
      makePickable(mesh.geometry)
      continue
    }

    // Take the mesh apart, one piece for each book, frame or key.
    const pieces = splitItems(mesh.geometry)
    const shared = name === KEYS ? bake(touchOff()) : null
    for (const [item, geometry] of pieces) {
      const { thing, uniforms } = shared ? { thing: { object: name, item }, uniforms: null } : touchOf(name, name === CLOCK || name === WINDOW ? 0 : item) // their parts belong to them
      const place = source.name === 'coffee' ? new Matrix4() : null
      const drink: Drink | undefined = place ? { uniforms: model.coffee.uniforms, place } : source.name === 'coffee_top' ? { uniforms: model.coffee.uniforms, place: 'surface' } : undefined
      const part = new Mesh(geometry, shared ?? bake(uniforms!, drink))
      part.userData.thing = thing
      part.castShadow = mesh.castShadow
      part.receiveShadow = true
      makePickable(geometry)
      const key = `${name}/${item}`
      let group = groups.get(key)
      const about = list.items[name]?.[item - 1]
      if (!group) {
        group = new Group()
        groups.set(key, group)
        model.root.add(group)
        if (shared) {
          const box = new Box3().copy(geometry.boundingBox!).applyMatrix4(mesh.matrixWorld)
          group.position.set((box.min.x + box.max.x) / 2, box.max.y, box.max.z)
          model.keys[item] = group
        } else if (name === WINDOW) {
          if (item > 1) group.position.set(...toThree(item === 2 ? list.sash.hinge : list.sash.lever))
          if (item === 2) model.sash = group
          if (item === 3) model.lever = group
        } else if (name === CLOCK) {
          group.position.set(...toThree(list.clock))
          if (item > 1) model.hands[item - 2] = group
        } else if (LOOSE.includes(name) && about?.front) {
          group.position.set(...toThree(about.middle!))
          const front = new Vector3(...toThree(about.front))
          const up = new Vector3(...toThree(about.up!))
          const facing = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(up, front), up, front)).invert()
          model.loose.push({ thing, group, uniforms: uniforms!, rest: group.position.clone(), facing, size: [0, 0], pull: front.y > 0.7 || name === CUP ? new Vector3(0, 0.13, 0.05) : new Vector3(0, 0, 0.19), out: 0 })
        }
      }
      group.add(placeAround(part, mesh.matrixWorld, group.position))
      if (place) {
        place.compose(part.position, part.quaternion, part.scale)
        aboveMaterial = bake(uniforms!, { uniforms: model.coffee.uniforms, place: new Matrix4() })
      }
    }
    mesh.removeFromParent()
  }

  model.root.add(model.board.spill)
  model.root.updateMatrixWorld(true)
  for (const loose of model.loose) {
    const size = new Vector3()
    for (const part of loose.group.children) {
      const box = new Box3()
      const { geometry, matrix } = part as Mesh
      const turned = new Matrix4().makeRotationFromQuaternion(loose.facing).multiply(matrix)
      const position = geometry.getAttribute('position')
      const v = new Vector3()
      for (const i of geometry.index!.array) box.expandByPoint(v.fromBufferAttribute(position, i).applyMatrix4(turned))
      size.max(box.getSize(new Vector3()))
    }
    loose.size = list.items[loose.thing.object][loose.thing.item - 1].hold ?? [size.x, size.y]
  }
  model.lanyard = new Lanyard(model.loose.find(({ thing }) => sameThing(thing, LANYARD))!.group, CALM)
  model.lanyardShadow = new LanyardShadow(model.lanyard, -d / 2, onChange)
  model.root.add(model.lanyardShadow.group)
  // The surface of the coffee moves, so it is made here, with the light of the one from the model.
  const inside = groups.get(`${CUP}/1`)!
  const flat = inside.children.find((part) => ((part as Mesh).material as MeshStandardMaterial).name === 'coffee_top') as Mesh
  const light = lightAcross(flat)
  const surface = new Mesh(surfaceOf(light), flat.material)
  const above = new Mesh(wallAbove(cup.wall!, cup.levels![0], light), aboveMaterial!)
  flat.removeFromParent()
  for (const part of [surface, above]) {
    part.raycast = () => {} // the cup around it is there for that
    part.frustumCulled = false
    inside.add(part)
  }
  model.sash!.attach(model.lever!)
  // The hands also dim the dial a little, below and to the right of them.
  model.hands.slice(0, 2).forEach((hand, i) => {
    const shade = new Group()
    for (const part of hand.children as Mesh[]) {
      const dim = new Mesh(part.geometry, new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.13 - 0.03 * i, depthWrite: false }))
      dim.position.copy(part.position)
      dim.quaternion.copy(part.quaternion)
      dim.scale.copy(part.scale)
      dim.raycast = () => {}
      shade.add(dim)
    }
    // Flat on the dial, 19 mm in front of the wall.
    shade.scale.z = 0.01
    shade.position.set(hand.position.x + 0.0022 + 0.0012 * i, hand.position.y - 0.0022 - 0.0012 * i, hand.position.z + 0.0192)
    hand.userData.shade = shade
    model.root.add(shade)
  })
  const book = groups.get(`${BOOK.object}/${BOOK.item}`)!
  const covers = book.children.map((part) => (part as Mesh).material as MeshStandardMaterial)
  model.book = { group: book, uniforms: touchOf(BOOK.object, BOOK.item).uniforms, cover: covers.find((m) => m.name === 'music_cover')?.map ?? null }
  const speaker = new Box3().setFromObject(groups.get(`${SPEAKER.object}/${SPEAKER.item}`)!)
  speaker.getCenter(model.speakerTop).setY(speaker.min.y + SPEAKER_HIGH)
  model.glass = glassOf(findScreen(model, 'mon_screen')!)
  model.macGlass = glassOf(findScreen(model, 'mb_screen')!)
  const white = new Box3()
  for (const key of [model.keys[1], model.keys[88]]) white.expandByObject(key)
  model.keysPlace = { middle: [(white.min.x + white.max.x) / 2, -(white.min.z + white.max.z) / 2, white.max.y], width: white.max.x - white.min.x }
  return model
}

/** The mesh that shines with the material of this name. */
export function findScreen(model: { root: Group }, material: string) {
  let found: Mesh | undefined
  model.root.traverse((o) => {
    if (((o as Mesh).material as MeshStandardMaterial | undefined)?.name === material) found ??= o as Mesh
  })
  return found
}

/** Makes a picture sit on a screen in the same way as the one from the model. */
export function fitTo(screen: Texture | null, picture: Texture) {
  picture.colorSpace = SRGBColorSpace
  picture.flipY = false
  picture.anisotropy = 8
  if (!screen) return
  const { repeat, offset, channel, wrapS, wrapT } = screen
  Object.assign(picture, { channel, wrapS, wrapT })
  picture.repeat.copy(repeat)
  picture.offset.copy(offset)
}

function glassOf(mesh: Mesh): Glass {
  const position = mesh.geometry.getAttribute('position')
  const corner = (i: number) => new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
  const index = [...mesh.geometry.index!.array]
  const all = [...new Set(index)].map(corner)
  // The glass may be curved: the way it faces is that of all its faces towards the room, large ones counting more.
  const front = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = index.slice(i, i + 3).map(corner)
    const normal = b.sub(a).cross(c.sub(a))
    if (normal.z > 0) front.add(normal)
  }
  front.normalize()
  const across = new Vector3(0, 1, 0).cross(front).normalize()
  const up = new Vector3().crossVectors(front, across)
  const [x, y, z] = [across, up, front].map((way) => all.map((p) => p.dot(way))).map((d) => [Math.min(...d), Math.max(...d)])
  const half = (d: number[]) => (d[0] + d[1]) / 2
  const middle = new Vector3().addScaledVector(across, half(x)).addScaledVector(up, half(y)).addScaledVector(front, half(z))
  const blender = (v: Vector3): Point => [v.x, -v.z, v.y]
  return { middle: blender(middle), front: blender(front), size: [x[1] - x[0], y[1] - y[0]] }
}

/** The middles of all that a view is about, largest first. */
export function placesOf(model: RoomModel, view: string) {
  const places: { at: Point; size: number }[] = []
  model.root.traverse((o) => {
    const thing = thingOf(o)
    if (!thing || viewOf(thing) !== view || !(o instanceof Mesh)) return
    const box = new Box3().copy(o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox)!).applyMatrix4(o.matrixWorld)
    const { x, y, z } = box.getSize(new Vector3())
    places.push({ at: box.getCenter(new Vector3()).toArray(), size: Math.max(x, z) * y })
  })
  return places.sort((a, b) => b.size - a.size).slice(0, 6).map(({ at }) => at)
}

/** Where the middle of a flat round surface is in its light map, and one radius along x and z from there. */
function lightAcross(mesh: Mesh) {
  const position = mesh.geometry.getAttribute('position')
  const uv = mesh.geometry.getAttribute('uv1')
  const points = [...new Set(mesh.geometry.index!.array)].map((i) => ({ at: new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrix), u: uv.getX(i), v: uv.getY(i) }))
  // Its rim also runs down the wall, with a print of its own.
  const middle = points.reduce((a, b) => (Math.hypot(b.at.x, b.at.z) < Math.hypot(a.at.x, a.at.z) ? b : a))
  const flat = points.filter(({ at }) => Math.abs(at.y - middle.at.y) < 0.0004)
  const b = flat.reduce((a, c) => (c.at.x > a.at.x ? c : a))
  const c = flat.reduce((a, d) => (d.at.z > a.at.z ? d : a))
  const place = new Matrix3().set(middle.at.x, b.at.x, c.at.x, middle.at.z, b.at.z, c.at.z, 1, 1, 1).invert()
  const print = new Matrix3().set(middle.u, b.u, c.u, middle.v, b.v, c.v, 1, 1, 1).multiply(place)
  const r = b.at.x
  const at = (x: number, z: number) => new Vector3(x, z, 1).applyMatrix3(print)
  const [o, x, z] = [at(0, 0), at(r, 0), at(0, r)]
  return new BufferAttribute(new Float32Array([o.x, o.y, x.x - o.x, x.y - o.y, z.x - o.x, z.y - o.y]), 2)
}
