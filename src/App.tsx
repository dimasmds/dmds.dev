import { Canvas, useLoader } from '@react-three/fiber'
import { type CSSProperties, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FileLoader, type Intersection, SRGBColorSpace, type Vector3 } from 'three'
import { Camera } from './camera/Camera'
import { flight } from './camera/flight'
import { atTheBook, atTheKeyboard, atTheKeys, atTheScreen, fitScreen, inTheHand, keysAcross, type Point, toThree, WHITE_KEYS } from './camera/views'
import type { RoomAction } from './desktop/system'
import { gamesOf, isConsole } from './objects/gameMenu'
import { RED } from './objects/keyboard'
import { MusicBook, type Page } from './objects/MusicBook'
import { filmic } from './room/filmic'
import { arrived } from './room/loading'
import { capOf, placesOf, type RoomModel, type SceneList } from './room/roomModel'
import { RoomScene, type Spin } from './room/RoomScene'
import { FirstPicture, Measure } from './room/Watch'
import { roomTime } from './roomTime'
import { chime } from './sound/rain'
import { answers, isLamp, isPedal, isWindow, type Item, LANYARD, leadsBack, OBJECTS, pathOf, sameThing, SPEAKER, stepTowards, type Thing, viewOf, VIEWS, viewsUnder } from './things'
import { type Action, Actions } from './tour/Actions'
import { remember, viewInUrl } from './tour/address'
import { ComputerScreen } from './tour/ComputerScreen'
import { turnClock } from './tour/turnClock'
import { useKeyboard } from './tour/useKeyboard'
import { useLight } from './tour/useLight'
import { useMusic } from './tour/useMusic'
import { useRadio, useRain } from './tour/useSounds'
import { uncover } from './ui/cover'
import { Dock, ICONS } from './ui/Dock'
import { PianoBar } from './ui/PianoBar'
import { Pointer } from './ui/Pointer'
import { Tags } from './ui/Tags'
import { hasWall, onWords, WallWords } from './ui/WallWords'
import { SAY, TAGS, wordsAt } from './ui/words'
import './ui/tour.css'

const loadDesktop = () => import('./desktop/Desktop')
const Desktop = lazy(loadDesktop)
const loadCards = () => import('./cards/CardTable')
const CardTable = lazy(loadCards)

// Relative when the page is hosted in a subfolder.
const BASE = __ROOM__
const TOUCH = matchMedia('(pointer: coarse)').matches
const MIDDLE_KEY = 25 // white key in the middle of the view: E4, just right of middle C

/** On a tall screen the room does not fit: the other half of it, with the piano and the window. */
const PIANO_SIDE = { tall: [-1.25, -0.35, 0.95] as Point, turn: [1.05, 1.45] as [number, number] }

/** The whole tour: where the visitor is, what they hold, and what happens when they touch something. */
export function App() {
  const [sceneText, bookText] = useLoader(FileLoader, [`${BASE}light/scene.json`, `${BASE}music/book.json`]) as string[]
  const list = useMemo(() => JSON.parse(sceneText) as SceneList, [sceneText])
  const pages = useMemo(() => JSON.parse(bookText) as Page[], [bookText])
  const spin = useRef<Spin>({ yaw: 0, pitch: 0 })
  const [model, setModel] = useState<RoomModel | null>(null)
  const [shown, setShown] = useState(false)
  const [settled, setSettled] = useState(false) // at the end of the way in
  const [screen, setScreen] = useState({ width: 960, height: 600 })
  const [at, setAt] = useState(() => (location.hash ? viewInUrl() : 'Desk')) // where the tour begins
  const [picked, setPicked] = useState<Thing | null>(null)
  const [hover, setHover] = useState<Thing | null>(null)
  const [centre, setCentre] = useState(MIDDLE_KEY)
  const [airy, setAiry] = useState(false) // the window is open
  const [game, setGame] = useState<number | null>(null) // chosen on the monitor, while the console is on
  const [drunk, setDrunk] = useState(0) // how often, from the coffee
  const [pianoSide, setPianoSide] = useState(false) // of the room, on a tall screen
  const [working, setWorking] = useState(false) // the desktop on the monitor is open, or the card table on the MacBook
  const [desktopUsed, setDesktopUsed] = useState(false)
  const [cardsUsed, setCardsUsed] = useState(false)

  const { phase, day, lampOn, setLampOn, clockText, turnDay } = useLight(at)
  const { radio, state: radioState, on: radioOn, station, isLast } = useRadio(() => {
    // Which one it is now, said by the speaker to those who stand there.
    if (at === 'Piano') setPicked((old) => (old && !sameThing(old, SPEAKER) ? old : { ...SPEAKER }))
  })
  const { piano, piece, pedal, broken, stop, holdPedal, follow, playPage, playPrelude, book } = useMusic(BASE, pages, () => radio.stop())
  const wake = () => piano.wake()
  const { raining, turnRain } = useRain(wake)
  const board = model?.board
  const { onCap, changeLights } = useKeyboard(board, at === 'Keyboard', wake, () => setPicked({ object: 'd_keyboard', item: 0 }))

  const infoOf = useCallback((t: Thing): { title: string; note?: string } => {
    const entry = OBJECTS[t.object]
    return list.items[t.object]?.[t.item - 1] ?? entry.items?.[t.item - 1] ?? entry
  }, [list])
  const item = picked && list.items[picked.object]?.[picked.item - 1]
  const held = item?.front ? picked : null
  const sips = list.items.d_cup[0].levels!.length - 1

  // --- Where the visitor is ---
  const tall = screen.width < screen.height
  const across = piece ? 26 : keysAcross(screen, TOUCH)
  const middleKey = piece ? 27 : Math.min(WHITE_KEYS - across / 2 + 0.5, Math.max(across / 2 - 0.5, centre))
  const side = book.close ? (book.page % 2 ? -1 : 1) : 0
  const spec = useMemo(() => {
    if (at === 'Book' && model) return atTheBook(list.music, model.keysPlace, side, screen)
    if (at === 'Keys' && model) return atTheKeys(model.keysPlace, across, middleKey, screen)
    if (at === 'Keyboard' && model) return atTheKeyboard(model.board.corners, screen)
    if (at === 'Monitor' && game === null && model) return atTheScreen(model.glass, screen)
    if (at === 'Room' && pianoSide && tall) return fitScreen({ ...list.views.Room, ...PIANO_SIDE }, list.room, screen)
    if (at === 'MacBook' && model) return atTheScreen(model.macGlass, screen)
    return fitScreen(list.views[at] ?? list.views.Piano, list.room, screen, { Monitor: 0.7, ThinkPad: 0.42, Books: 0.78 }[at])
  }, [at, model, across, middleKey, game, list, pianoSide, screen, side, tall])

  const enter = useCallback((view: string) => {
    follow(view)
    setPicked(null)
    setHover(null)
    setWorking(false)
    if (view === 'MacBook') setCardsUsed(true)
    if (view === 'Monitor') setDesktopUsed(true)
    else setGame(null) // the console goes off again, so that the monitor is there for the desktop
    setAt((old) => {
      if (view === 'Room') setPianoSide(pathOf(old).some((v) => v === 'Piano' || v === 'Window'))
      return view
    })
    if (view === 'Desk' || view === 'Monitor') void loadDesktop().catch(() => {}) // tried again when it opens
    if (view === 'Desk' || view === 'MacBook') void loadCards().catch(() => {})
  }, [follow])
  const go = useCallback((view: string) => {
    remember(view)
    enter(view)
  }, [enter])
  const pick = useCallback((thing: Thing | null) => {
    spin.current.yaw = thing?.object === 'd_cup' ? 0.1 : 0.32 // a little from the side, so the spine shows
    spin.current.pitch = thing?.object === 'd_cup' ? 0.3 : 0.04 // into the cup
    setPicked(thing)
  }, [])
  const back = useCallback(() => {
    const { parent } = VIEWS[at]
    if (held) pick(null)
    else if (book.close) book.zoomOut()
    else if (parent) go(parent)
  }, [at, book.close, go, held, pick])

  // --- The console, the radio and the lanyard ---
  const games = useMemo(() => gamesOf(list.items.d_games), [list])
  const turnConsole = (on: boolean) => {
    chime(piano.wake(), on)
    setGame(on ? 0 : null)
    if (on) go('Monitor')
  }
  const nextStation = () => {
    stop()
    radio.next(piano.wake())
  }
  const hush = () => {
    stop()
    radio.stop()
    if (raining) turnRain(false)
  }
  // The lanyard stirs a little as someone comes near.
  useEffect(() => {
    if (at !== 'Pins' || !model) return
    const timer = setTimeout(() => model.lanyard.stir(), 700) // on the way there, while the picture moves anyway
    return () => clearTimeout(timer)
  }, [at, model])
  /** The lanyard can be pulled aside, and the hands of the clock turned. */
  const grab = (thing: Thing | null, point: Vector3) => {
    if (!held && sameThing(thing, LANYARD) && (at === 'Pins' || at === 'Desk')) return model!.lanyard.grab(point)
    return at === 'Clock' && thing?.object === 'd_clock' ? turnClock(list.clock, point) : null
  }

  // --- The computers. The desktop has the monitor while the console is off ---
  const atDesktop = at === 'Monitor' && game === null
  const atCards = at === 'MacBook'
  const atScreen = atDesktop || atCards
  const thirsty = useRef(false) // on the way to the coffee, through the wormhole
  const onArrive = useCallback(() => {
    setSettled(true)
    if (atScreen) setWorking(true)
    if (thirsty.current && at === 'Desk') pick({ object: 'd_cup', item: 1 })
    thirsty.current = false
  }, [at, atScreen, pick])
  const onCoffee = useCallback(() => {
    go('Desk')
    thirsty.current = true
  }, [go])
  const showWork = () => {
    setGame(null)
    go('Monitor')
  }
  const leaveDesktop = useCallback(() => go('Desk'), [go])
  const onRoom = (action: RoomAction) => {
    if (action === 'piano') go('Keys')
    else if (action === 'console') turnConsole(true)
    else if (action === 'radio') nextStation()
    else if (action === 'rain') turnRain(!raining)
    else if (action === 'day') turnDay()
    else setLampOn(!lampOn)
  }

  /** Something else from the same shelf, to take instead of what is in the hand. */
  const isOther = (thing: Thing | null) => !!thing && !sameThing(thing, held) && !!list.items[thing.object]?.[thing.item - 1]?.front && !stepTowards(thing, at)
  const drink = () => setDrunk(drunk === sips ? 0 : drunk + 1)
  /** The lower outer corners of the music book turn its pages: -1 back, 1 on. */
  const cornerOf = (thing: Thing | null, hit?: Intersection) => {
    if (at !== 'Book' || thing?.object !== 'd_music' || !hit?.uv || hit.uv.y > 0.17) return 0
    const left = thing.item % 2 === 1
    if (hit.uv.x < 0.24 && (left || book.close)) return book.canTurn(-1) ? -1 : 0
    return hit.uv.x > 0.76 && (!left || book.close) && book.canTurn(1) ? 1 : 0
  }
  const wordAt = (x: number, y: number) => {
    if (!overlay.current?.matches('.telling:not(.quiet, .away)')) return null
    const i = [...overlay.current.children].findIndex((tag) => {
      const { left, right, top, bottom } = tag.lastElementChild!.getBoundingClientRect()
      return left < right && x > left - 4 && x < right + 4 && y > top - 6 && y < bottom + 6
    })
    return dots[i]?.view ?? null
  }
  const tap = (tapped: Thing | null, hit?: Intersection, near?: boolean) => {
    setHover(null)
    if (held) {
      if (!sameThing(tapped, held)) pick(isOther(tapped) ? tapped : null)
      else if (held.object === 'd_cup') drink()
      return
    }
    if (at === 'Monitor' && game !== null && hit?.uv) {
      const chosen = model?.menu?.gameAt(hit.object, hit.uv.x, hit.uv.y) ?? null
      if (chosen !== null) return setGame(chosen)
      if (tapped?.object === 'd_monitor') return
    }
    if (at === 'Keys' && tapped?.object === 'd_piano_keys') return // only a near miss
    if (at === 'Keyboard' && tapped?.object === 'd_keyboard') return // its caps are dealt with elsewhere
    if (at === 'Keys' && tapped && isPedal(tapped.object)) {
      holdPedal(!pedal)
      return pick(tapped)
    }
    const height = hit?.uv?.y ?? 0
    if (at === 'Book' && tapped?.object === 'd_music') {
      const corner = cornerOf(tapped, hit)
      if (corner) return book.turn(corner)
      const { rows, steps } = pages[tapped.item - 1]
      const row = rows?.find(([top, bottom]) => 1 - height > top && 1 - height < bottom)
      if (row) playPage(row[2])
      else if (steps && piece?.page === tapped.item) stop()
      else if (steps) playPage(tapped.item)
      return
    }
    const thing = tapped && answers(tapped, at) ? tapped : null
    const next = thing && stepTowards(thing, at)
    // Words on the wall do what they say. Those that only tell something are part of the wall.
    const does = !thing && onWords(hit?.point) && { Window: () => setAiry(!airy), Clock: roomTime.shifted && (() => roomTime.back()), Headphones: () => turnRain(!raining) }[at]
    if (does) {
      does()
    } else if (!thing) {
      if (!near && !flight.active && leadsBack(tapped, at)) back()
      else pick(null)
    } else if (isLamp(thing.object)) setLampOn(!lampOn)
    else if (next) go(next)
    else if (isWindow(thing.object)) setAiry(!airy)
    else if (isConsole(thing.object, thing.item)) turnConsole(game === null)
    else if (thing.object === 'd_headphones') turnRain(!raining)
    else if (at === 'ThinkPad') model?.saver?.next()
    else if (thing.object === 'd_clock') roomTime.back()
    else if (sameThing(thing, SPEAKER)) {
      nextStation()
      pick(radio.playing ? { ...thing } : null)
    }
    else pick(sameThing(thing, picked) ? null : thing)
  }

  // --- What can be browsed one by one ---
  const shelf = { Books: 'd_books', Games: 'd_games', Pins: 'd_pins' }[at]
  const browse = (step: number) => {
    if (!shelf) return
    const all = list.items[shelf].flatMap((it: Item, i) => (it.front ? [{ object: shelf, item: i + 1, x: it.middle![0], z: it.middle![2] }] : []))
    // Left to right, one board or row after the other.
    all.sort((a, b) => (Math.abs(a.z - b.z) > 0.1 ? b.z - a.z : a.x - b.x))
    const now = all.findIndex((t) => sameThing(t, picked))
    const { object, item: number } = all[now < 0 ? (step > 0 ? 0 : all.length - 1) : (now + step + all.length) % all.length]
    pick({ object, item: number })
  }

  // --- Pointing ---
  const next = hover && !isLamp(hover.object) ? stepTowards(hover, at) : null
  const glows = useCallback((t: Thing) => {
    if (!hover) return false
    if (isLamp(hover.object)) return isLamp(t.object)
    if (next) return !isLamp(t.object) && pathOf(viewOf(t)).includes(next)
    // Laptops and such are made of several objects.
    return sameThing(t, hover) || (hover.item === 0 && t.item === 0 && OBJECTS[t.object].title === OBJECTS[hover.object].title)
  }, [hover, next])
  const [corner, setCorner] = useState(0)
  const onHover = (under: Thing | null, hit?: Intersection, near?: boolean) => {
    if (at === 'Keyboard' && under?.object === 'd_keyboard') {
      const cap = capOf(hit)
      setHover(cap === RED && !picked ? under : null)
      return cap ? 'pointer' : 'default'
    }
    const turns = cornerOf(under, hit)
    const blank = under?.object === 'd_music' && !turns && !pages[under.item - 1].steps && !pages[under.item - 1].rows
    const thing = under && !blank && (isPedal(under.object) && at === 'Keys' ? true : held ? isOther(under) : !sameThing(under, picked) && answers(under, at)) ? under : null
    setCorner(turns)
    setHover((old) => (sameThing(old, thing) ? old : thing))
    if (thing || (held?.object === 'd_cup' && sameThing(under, held))) return 'pointer'
    return !sameThing(under, held) || !held ? (held || (!near && leadsBack(under, at)) ? 'zoom-out' : 'grab') : 'grab'
  }
  const nameOf = (thing: Thing) => {
    if (isLamp(thing.object)) return SAY.lamp(lampOn)
    if (next) return TAGS[next]
    if (thing.object === 'd_keyboard') return SAY.red
    if (isPedal(thing.object)) return SAY.pedal(pedal)
    if (corner) return SAY.corner(corner)
    if (isWindow(thing.object)) return SAY.window(airy)
    if (thing.object === 'd_clock') return SAY.clock(roomTime.shifted)
    if (isConsole(thing.object, thing.item)) return SAY.console(game !== null)
    if (thing.object === 'd_headphones') return SAY.headphones(raining)
    if (thing.object === 'd_music') return pages[thing.item - 1].title
    if (sameThing(thing, SPEAKER)) return SAY.speaker(radioOn, isLast)
    return infoOf(thing).title
  }

  // --- Along the room, and along what is in it ---
  const gaming = at === 'Monitor' && game !== null
  const siblings = viewsUnder(at === 'Room' ? 'Room' : VIEWS[at].parent!)
  /** To the right with 1, to the left with -1. */
  const step = (way: number) => {
    if (gaming) setGame((game + way + games.length) % games.length)
    else if (held && shelf) browse(way)
    else if (at === 'Book') book.turn(way)
    else if (at === 'Keys') {
      if (!piece && across < WHITE_KEYS) setCentre(middleKey + way * 7)
    } else go(siblings[at === 'Room' ? (way > 0 ? siblings.length - 1 : 0) : (siblings.indexOf(at) + way + siblings.length) % siblings.length])
  }
  const swipe = (way: number, flick: boolean) => {
    // What is pulled to the left makes room for what is on the right.
    if (held && !shelf) return // nothing next to it
    if (at !== 'Room') step(-way)
    else if (tall && pianoSide === way < 0) setPianoSide(!pianoSide)
    else if (!flick || tall) step(-way)
  }
  useEffect(() => {
    if (atScreen) return // it has its own keys
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  useEffect(() => {
    const returned = () => {
      // Back first puts away what is in the hand.
      if (held) {
        remember(at)
        pick(null)
      } else enter(viewInUrl())
    }
    addEventListener('popstate', returned)
    return () => removeEventListener('popstate', returned)
  }, [at, enter, held, pick])
  useEffect(() => {
    if (shown && at !== 'Room') enter(at) // on the way there
  }, [shown]) // eslint-disable-line
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && settled && !working && back()
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [settled, working, back])

  // --- What is said about it ---
  const path = pathOf(at)
  const area = path.at(-2) ?? 'Room'
  const { parent } = VIEWS[at]
  const pieceName = piece?.page ? pages[piece.page - 1].title : SAY.bach
  const speakerInfo = radioOn ? { title: `${station.name} ${station.at}`, note: radioState === 'tuning' ? SAY.tuning : 'FM Bandung' } : radioState === 'lost' ? SAY.noSignal : infoOf(SPEAKER)
  const sounding = piece ? pieceName : radioOn ? station.name : 'the rain'
  const info = picked && (sameThing(picked, SPEAKER) ? speakerInfo : picked.object === 'd_keyboard' && board ? { title: board.about.name, note: '' } : isPedal(picked.object) && at === 'Keys' ? null : infoOf(picked))
  const words = settled && !atScreen ? wordsAt(at, { airy, raining, playing: !!piece, radio: radioState === 'on', consoleOn: game !== null, time: clockText, phase, shifted: roomTime.shifted }) : null
  // Beside what is in the hand, or below it where there is no room.
  const story = held && model ? info : null
  const hand = held && model ? inTheHand(model.loose.find(({ thing }) => sameThing(thing, held))!.size, spec.fov, screen.width / screen.height) : null
  const heard = at === 'Keys' && picked && isPedal(picked.object) ? [pedal ? 'Pedal down' : 'Pedal up'] : story ? [story.title, story.note] : info ? [info.title, info.note] : words ? [at !== 'Clock' && words.title, words.more] : []
  const labelled = hover ?? (held ? null : picked)
  // What only has a name says it for a moment.
  useEffect(() => {
    if (!picked || held) return
    const timer = setTimeout(setPicked, 7000, null)
    return () => clearTimeout(timer)
  }, [held, picked])
  // --- Small dots on what leads somewhere ---
  const label = useRef<HTMLDivElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const sign = useRef<HTMLButtonElement>(null)
  const signAt = useMemo((): Point => {
    if (!model) return [0, 0, 0]
    const [x, y, z] = model.glass.middle
    return toThree([x, y, z + model.glass.size[1] / 2 + 0.066 /* above the webcam */])
  }, [model])
  const dots = useMemo(() => (picked || !model ? [] : viewsUnder(at).map((view) => {
    if (view === 'Keys') return { view, places: [toThree(model.keysPlace.middle)] }
    const middle = toThree(list.views[view]?.to ?? (view === 'Keyboard' ? list.keyboard.place : list.music.middle))
    return { view, places: at === 'Room' ? [middle] : [...placesOf(model, view), middle] }
  })).filter(({ view }) => view !== 'Monitor' /* it has a sign */), [at, list, model, picked])
  const zoom = (way: number, under: Thing | null) => {
    if (at === 'Book' && way > 0) {
      // From the whole book to one page.
      if (book.close) return false
      book.zoomTo(under?.object === 'd_music' ? under.item : undefined)
      return true
    }
    if (way < 0) {
      if (!held && !VIEWS[at].parent) return false
      back()
      return true
    }
    const thing = under && answers(under, at) ? under : null
    const closer = thing && !isLamp(thing.object) && stepTowards(thing, at)
    if (!closer || picked) return false
    go(closer)
    return true
  }

  // --- Everything as buttons too ---
  const actions = (): Action[] => {
    if (at === 'Book') {
      return [
        { name: 'Previous', run: () => book.turn(-1), disabled: !book.canTurn(-1) },
        ...book.playable.map((n) => (piece?.page === n ? { name: 'Stop', run: stop, pressed: true } : { name: `Play page ${n}`, run: () => playPage(n) })),
        { name: 'Next', run: () => book.turn(1), disabled: !book.canTurn(1) },
      ]
    }
    if (held?.object === 'd_cup') return [{ name: drunk === sips ? 'Pour another one' : 'Take a sip', run: drink }]
    if (gaming) return [{ name: 'Previous', run: () => step(-1) }, { name: 'Switch off', run: () => turnConsole(false) }, { name: 'Next', run: () => step(1) }]
    if (at === 'Headphones') return [{ name: raining ? 'Stop the rain' : 'Listen to the rain', run: () => turnRain(!raining), pressed: raining }]
    if (at === 'Piano') return [{ name: radioOn ? 'Next radio station' : 'Listen to Bandung radio', run: nextStation }]
    if (at === 'Keyboard') return [{ name: 'Change the lights', run: changeLights }]
    if (at === 'Window') return [{ name: airy ? 'Close the window' : 'Open the window', run: () => setAiry(!airy) }]
    if (at === 'Clock') return [{ name: 'An hour earlier', run: () => roomTime.turn(-60) }, { name: 'The time now', run: () => roomTime.back() }, { name: 'An hour later', run: () => roomTime.turn(60) }]
    if (at === 'Games' && !picked) return [{ name: 'Look at the games', run: () => browse(1) }, { name: game === null ? 'Switch on the PS4' : 'Switch off the PS4', run: () => turnConsole(game === null) }]
    return shelf ? [{ name: 'Previous', run: () => browse(-1) }, { name: 'Next', run: () => browse(1) }] : []
  }

  const onReady = useCallback((m: RoomModel) => {
    setModel(m)
    arrived({ model: 1, light: 1 })
  }, [])
  const letIn = useCallback(() => void uncover().then(() => setShown(true)), [])

  return (
    <>
      <Canvas frameloop="demand" dpr={[1, 2]} camera={{ near: 0.02, far: 12, fov: 48 }} gl={{ stencil: true /* for RoomScene's dim */, toneMapping: filmic, outputColorSpace: SRGBColorSpace }} onCreated={({ gl }) => void (gl.debug.checkShaderErrors = import.meta.env.DEV /* asking takes seconds */)}>
        <color attach="background" args={['#0b0d12']} />
        <Measure onSize={setScreen} />
        <Camera ready={shown} room={list.room} spec={spec} again={held ? `${held.object}/${held.item}` : ''} onArrive={onArrive} />
        <Suspense fallback={null}>
          <RoomScene base={BASE} list={list} lampOn={lampOn} day={day} airy={airy} wantsDay={settled && (at === 'Clock' || at === 'Window' || at === 'Desk')} clockSeen={at === 'Clock' ? 2 : at === 'Room' || at === 'Desk' ? 1 : 0} glows={glows} held={held} drunk={drunk} spin={spin.current} piano={piano} boardSeen={at === 'Keyboard' ? 2 : at === 'Desk' ? 1 : 0} radio={radioState} speakerSeen={at === 'Room' || at === 'Piano'} cardsSeen={atCards ? working : at === 'Desk' && cardsUsed} game={game} inside={settled} watched={at === 'Desk' || at === 'ThinkPad'} onReady={onReady} />
        </Suspense>
        {model && (
          <Suspense fallback={null}>
            {book.wanted && <MusicBook base={BASE} model={model} place={list.music} pages={pages} open={at === 'Book'} page={book.page} playing={at === 'Book' && piece?.page ? piece : null} />}
          </Suspense>
        )}
        {model && <Tags model={model} overlay={overlay} anchors={dots} sign={sign} signAt={signAt} label={label} labelled={labelled} />}
        {model && <WallWords view={at} tall={tall} words={held ? null : words} ink={day} />}
        {model && <FirstPicture onShown={letIn} />}
        {model && (
          <Pointer model={model} playing={at === 'Keys' || at === 'Book'} typing={at === 'Keyboard'} onCap={onCap} held={held} spin={spin.current} piano={piano} wordAt={wordAt} onWord={go} onTap={tap} onGrab={grab} onSwipe={swipe} onHover={onHover} onZoom={zoom} onPlay={() => { piano.wake(); stop() }} />
        )}
      </Canvas>

      <div className={day ? 'over ink' : 'over'}>
        <div className="dots" ref={overlay} aria-hidden="true">{dots.map(({ view }) => <span key={view} hidden><i /></span>)}</div>
        {settled && !picked && (at === 'Room' || at === 'Desk') && <button className="sign" ref={sign} onClick={showWork} hidden>my work</button>}
        {labelled && (hover || info) && (
          <div className={held ? 'label dark' : 'label'} ref={label} key={`${labelled.object}/${labelled.item}`}>
            {hover ? nameOf(hover) : <>{info!.title}{info!.note && <small>{info!.note}</small>}</>}
          </div>
        )}
      </div>

      {settled && (
        <>
          {(held || parent) && (
            <button className="round back" onClick={back} aria-label={held ? 'Put it back' : book.close ? 'Whole book' : `Back to ${VIEWS[parent!].label}`}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
            </button>
          )}
          {(piece || radioOn || raining) && (
            <button className="round sound" onClick={hush} aria-label={`Stop ${sounding}`} title={`Stop ${sounding}`}><i /><i /><i /></button>
          )}
          {story && hand && (
            <div className={hand.beside ? 'story beside' : 'story'} key={story.title} style={{ '--x': `${100 * (0.5 + hand.aside + hand.wide / 2)}%`, '--y': `${100 * (0.5 - hand.above + hand.tall / 2)}%` } as CSSProperties}>
              <h2>{story.title}</h2>
              {story.note && <p>{story.note}</p>}
            </div>
          )}
          {broken && (at === 'Keys' || at === 'Book') ? <p className="say">{SAY.noPiano}</p>
            : words && !held && !hasWall(at, tall) && <p className="say" key={words.title}><strong>{words.title}</strong> {words.more}</p>}
          <p className="heard" aria-live="polite">{heard.filter(Boolean).join('. ').replaceAll(/([.?!])\. /g, '$1 ')}</p>
          {/* Out of sight until someone moves through the page with the Tab key. */}
          <div className="controls">
            {at === 'Keys' ? (
              <PianoBar piano={piano} pedal={pedal} onPedal={holdPedal} all={across >= WHITE_KEYS} centre={middleKey} playing={!!piece} onPlay={() => (piece ? stop() : playPrelude())} onStop={stop} onMove={setCentre} />
            ) : <Actions of={actions()} />}
            {area !== 'Room' && viewsUnder(area).length > 0 && at !== 'Keys' && at !== 'Book' && !picked && (
              <Dock key={area} label={`Closer at the ${VIEWS[area].label}`} at={at} onGo={go} places={viewsUnder(area).map((id) => ({ id, name: VIEWS[id].label }))} />
            )}
            <Dock main label="Places in the room" at={area} onGo={go} places={['Room', ...viewsUnder('Room')].map((id) => ({ id, name: VIEWS[id].label }))}>
              <button className="lamp" onClick={turnDay} aria-label={`Make it ${roomTime.next.phase.toLowerCase()}`}>{ICONS.Day}<span>{phase}</span></button>
              <button className="switch" aria-pressed={lampOn} onClick={() => setLampOn(!lampOn)}>{ICONS.Lamp}<span>Lamp</span></button>
            </Dock>
          </div>
        </>
      )}
      {desktopUsed && (
        <ComputerScreen open={working && atDesktop} glass={model?.glass.size} screen={screen} onLeave={leaveDesktop}>
          <Desktop open={working && atDesktop} day={day} onLeave={leaveDesktop} onRoom={onRoom} />
        </ComputerScreen>
      )}
      {cardsUsed && (
        <ComputerScreen open={working && atCards} glass={model?.macGlass.size} screen={screen} onLeave={leaveDesktop}>
          <CardTable open={working && atCards} day={day} onLeave={leaveDesktop} onCoffee={onCoffee} />
        </ComputerScreen>
      )}
    </>
  )
}
