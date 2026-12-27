/**
 * What can be tapped, and where that takes you. Names of objects come from the
 * Blender scripts; names of views are in blender/realism.py, except Keys, which
 * is worked out in views.ts.
 */

/** The view you came from, and what to call the view on screen. Side by side as they are in the room, from left to right. */
export const VIEWS: Record<string, { parent?: string; label: string }> = {
  Room: { label: 'Room' },
  Piano: { parent: 'Room', label: 'Piano' },
  Window: { parent: 'Room', label: 'Window' },
  Shelf: { parent: 'Room', label: 'Bookshelf' },
  Pins: { parent: 'Room', label: 'Pins' },
  Desk: { parent: 'Room', label: 'Desk' },
  MacBook: { parent: 'Desk', label: 'MacBook' },
  Keyboard: { parent: 'Desk', label: 'Keyboard' },
  Monitor: { parent: 'Desk', label: 'Monitor' },
  Clock: { parent: 'Desk', label: 'Clock' },
  ThinkPad: { parent: 'Desk', label: 'ThinkPad' },
  Books: { parent: 'Shelf', label: 'Books' },
  Headphones: { parent: 'Shelf', label: 'Headphones' },
  Games: { parent: 'Shelf', label: 'Games' },
  Keys: { parent: 'Piano', label: 'Play the piano' },
  Book: { parent: 'Piano', label: 'Music book' },
  Painting: { parent: 'Piano', label: 'The Starry Night' },
}

export type Item = {
  title: string
  note: string
  /** Where it stands and which way its front and top face, in Blender axes. */
  middle?: [number, number, number]
  front?: [number, number, number]
  up?: [number, number, number]
  /** Width and height of the front, for things lying down. */
  size?: [number, number]
  /** Width and height of the part to look at when it is in the hand, if not all of it. */
  hold?: [number, number]
  /** How high the coffee stands after each time someone drank, from the middle of the cup. */
  levels?: number[]
  /** Height and radius along the inside of the cup, from the bottom up. */
  wall?: [number, number][]
  /** When it has a view of its own. */
  view?: string
}

type Entry = {
  title: string
  note?: string
  view: string
  items?: Item[]
  /** Only leads somewhere: once there, tapping it does nothing. */
  backdrop?: true
}

const desk = (title: string, note?: string): Entry => ({ title, note, view: 'Desk' })
const piano = (title: string, note?: string): Entry => ({ title, note, view: 'Piano' })
const thinkpad: Entry = { title: 'ThinkPad', note: 'The daily driver', view: 'ThinkPad' }
const macbook: Entry = { title: 'MacBook', note: 'What’s cooking', view: 'MacBook' }
const window_: Entry = { title: 'Window', view: 'Window', backdrop: true }

export const OBJECTS: Record<string, Entry> = {
  d_desk: { ...desk('Desk'), backdrop: true },
  d_thinkpad: thinkpad,
  d_screen: thinkpad,
  d_macbook: macbook,
  d_macbook_lid: macbook,
  d_monitor: { title: 'Monitor', view: 'Monitor' },
  d_rack: { title: 'Pins', view: 'Pins', backdrop: true },
  d_pins: { title: 'Pins', view: 'Pins' },
  d_clock: { title: 'Clock', view: 'Clock' },
  d_keyboard: { title: 'Mechanical keyboard', note: 'Click clack', view: 'Keyboard' },
  d_reading: desk('Books'),
  d_cup: desk('Kopi Ketuk'),
  d_plant: desk('Plant', 'Very low drama.'),
  d_leaves: desk('Plant', 'Very low drama.'),
  d_lamp: desk('Desk lamp'),
  d_lamp_metal: desk('Desk lamp'),
  d_bulb: desk('Desk lamp'),
  d_chair_desk: desk('Desk chair', 'Have a seat.'),
  d_chair_net: desk('Desk chair', 'Have a seat.'),
  d_shelf: { title: 'Bookshelf', view: 'Shelf', backdrop: true },
  d_books: { title: 'Books', view: 'Books' },
  d_games: { title: 'Games', view: 'Games' },
  d_headphones: { title: 'Headphones', note: 'Sony', view: 'Headphones' },
  d_piano: { ...piano('Digital piano'), backdrop: true },
  d_piano_metal: { ...piano('Digital piano'), backdrop: true },
  d_piano_keys: { title: 'Piano keys', view: 'Keys' },
  d_piano_things: {
    ...piano('Digital piano'),
    items: [{ title: 'Table lamp', note: 'Mood: cozy.' }, { title: 'Speaker', note: '' }, { title: 'Studio Ghibli OST Best', note: 'Easy piano book', view: 'Book' }],
  },
  d_music: { title: 'Music book', view: 'Book' }, // the same book when open; items are its pages
  d_chair_piano: piano('Piano chair', 'Best seat in the house.'),
  d_painting: { title: 'The Starry Night', note: 'Vincent van Gogh, 1889', view: 'Painting' },
  d_window: window_,
  d_curtain: window_,
}

export const isLamp = (object: string) => ['d_lamp', 'd_lamp_metal', 'd_bulb'].includes(object)

export const isPedal = (object: string) => object === 'd_piano_metal'

/** It plays music by itself. */
/** Hangs from the rack, and swings. */
export const LANYARD: Thing = { object: 'd_pins', item: 19 }
export const SPEAKER: Thing = { object: 'd_piano_things', item: 2 }

export const isWindow = (object: string) => object === 'd_window' || object === 'd_curtain'

/** One object, or one item of it, counted from 1. */
export type Thing = { object: string; item: number }

export const sameThing = (a: Thing | null, b: Thing | null) => a?.object === b?.object && a?.item === b?.item

/** From the view itself up to Room. */
export function pathOf(view: string) {
  const path = [view]
  for (let v = VIEWS[view].parent; v; v = VIEWS[v].parent) path.push(v)
  return path
}

/** The view that shows a thing best. */
export const viewOf = ({ object, item }: Thing) => OBJECTS[object].items?.[item - 1]?.view ?? OBJECTS[object].view

/** The next view towards a thing: one step closer each time. Null when already there. */
export function stepTowards(thing: Thing, from: string): string | null {
  const down = pathOf(viewOf(thing)).reverse()
  const shared = pathOf(from).find((v) => down.includes(v))! // Room at the latest
  return down[down.indexOf(shared) + 1] ?? null
}

/** Whether anything happens when it is tapped from this view. */
export const answers = (thing: Thing, from: string) => isLamp(thing.object) || (isWindow(thing.object) && from === 'Window') || !OBJECTS[thing.object].backdrop || stepTowards(thing, from) !== null

/**
 * Whether a tap on something that does not answer goes back: on the wall or the floor, or on the
 * furniture around what is on screen. Not on the piano while playing, where fingers miss.
 */
export const leadsBack = (thing: Thing | null, from: string) =>
  !!VIEWS[from].parent && (!thing || (!!OBJECTS[thing.object].backdrop && viewOf(thing) !== from && from !== 'Keys' && from !== 'Book'))

/** The four or so views that lie directly under one. */
export const viewsUnder = (view: string) => Object.keys(VIEWS).filter((v) => VIEWS[v].parent === view)
