import type { Phase } from '../roomTime'

/** Everything the room says, except what belongs to one book, game, pin or cup: those are in the Blender scripts. */

export type Words = { title: string; more?: string }

export type Mood = {
  /** The window is open. */
  airy: boolean
  raining: boolean
  playing: boolean
  /** From the speaker. */
  radio: boolean
  consoleOn: boolean
  /** On the clock. */
  time: string
  phase: Phase
  /** Someone turned the clock. */
  shifted: boolean
}

/** What is written on the wall at each view: a few words, never how it works, because finding that out is the fun. Nothing at the start. */
export function wordsAt(view: string, { airy, raining, playing, radio, consoleOn, time, phase, shifted }: Mood): Words | null {
  switch (view) {
    case 'Piano': return { title: playing ? 'Shh, listen.' : radio ? 'Sounds like home.' : 'Play something?' }
    case 'Window': return { title: airy ? 'Ahh, better.' : 'Could use some air.' }
    case 'Shelf': return { title: 'The good stuff.' }
    case 'Pins': return { title: 'Things that stuck.' }
    case 'Desk': return { title: 'Where it all happens.' }
    case 'ThinkPad': return { title: 'The daily driver.' }
    case 'Keyboard': return { title: 'Click clack.' }
    case 'Clock': return { title: time, more: shifted ? `${phase}, because you said so.` : `${phase} here in Bandung.` }
    case 'Books': return { title: 'Take one.' }
    case 'Games': return consoleOn ? null : { title: 'Player two?' }
    case 'Headphones': return { title: raining ? 'Rain mode: on.' : 'Rain, anyone?' }
    case 'Painting': return { title: 'The Starry Night', more: 'Vincent van Gogh, 1889. Not the original, sadly.' }
    case 'Book': return { title: playing ? 'Lovely, right?' : 'Pick a tune.' }
    case 'Keys': return playing ? null : { title: 'Go on, play.' }
    default: return null
  }
}

/** Over the things that lead somewhere, for a mouse that is on them. */
export const TAGS: Record<string, string> = {
  Room: 'the room',
  Piano: 'play me',
  Window: 'fresh air',
  Shelf: 'good stuff',
  Pins: 'my stack',
  Desk: 'my desk',
  MacBook: 'what’s cooking',
  Keyboard: 'click clack',
  Monitor: 'my work',
  Clock: 'time travel',
  ThinkPad: 'daily driver',
  Books: 'grab a book',
  Headphones: 'rain sounds',
  Games: 'player two?',
  Keys: 'play me',
  Book: 'sheet music',
  Painting: 'starry night',
}

export const SAY = {
  lamp: (on: boolean) => (on ? 'lights off' : 'lights on'),
  pedal: (down: boolean) => (down ? 'let it go' : 'hold it down'),
  red: 'more lights',
  corner: (way: number) => (way < 0 ? 'one back' : 'next one'),
  window: (open: boolean) => (open ? 'close it up' : 'let some air in'),
  clock: (shifted: boolean) => (shifted ? 'back to now' : 'drag a hand'),
  console: (on: boolean) => (on ? 'back to sleep' : 'wake it up'),
  headphones: (raining: boolean) => (raining ? 'enough rain' : 'play some rain'),
  speaker: (playing: boolean, last: boolean) => (!playing ? 'Bandung radio' : last ? 'enough radio' : 'next station'),
  tuning: 'looking for it…',
  noSignal: { title: 'No signal', note: 'Only noise.' },
  bach: 'Prelude in C major',
  noPiano: 'The piano won’t load. Step back and try once more?',
}
