import { useEffect } from 'react'
import type { Piano } from '../sound/piano'

type Props = {
  piano: Piano
  /** All 88 keys are in view, so there is nowhere to move. */
  all: boolean
  /** White key in the middle of the view, from 0. */
  centre: number
  playing: boolean
  pedal: boolean
  onPedal: (down: boolean) => void
  onPlay: () => void
  onStop: () => void
  onMove: (centre: number) => void
}

// The letter row is the white keys and the row above it the black ones, from C.
const LETTERS = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL']
const OCTAVE = 7 // white keys

export function PianoBar({ piano, all, centre, playing, pedal, onPedal, onPlay, onStop, onMove }: Props) {
  // The space bar holds it down, unless that is pressing a button.
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || (e.target instanceof HTMLElement && e.target.closest('button, summary, a'))) return
      onPedal(e.type === 'keydown')
    }
    addEventListener('keydown', press)
    addEventListener('keyup', press)
    return () => {
      removeEventListener('keydown', press)
      removeEventListener('keyup', press)
    }
  }, [onPedal])

  useEffect(() => {
    const held = new Map<string, number>()
    const down = (e: KeyboardEvent) => {
      const letter = LETTERS.indexOf(e.code)
      if (letter < 0 || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      onStop()
      piano.wake()
      // The C at or below the middle of the view. White key 2 is the lowest C, key 4 of the 88.
      const octave = Math.min(6, Math.max(0, Math.floor((centre - 2) / OCTAVE)))
      const key = 4 + octave * 12 + letter
      held.set(e.code, key)
      piano.press(key, 0.7)
    }
    const up = (e: KeyboardEvent) => {
      const key = held.get(e.code)
      held.delete(e.code)
      if (key) piano.release(key)
    }
    const away = () => {
      for (const key of held.values()) piano.release(key)
      held.clear()
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', away)
    return () => {
      away()
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', away)
    }
  }, [centre, onStop, piano])

  return (
    <div className="row">
      {!all && !playing && <button onClick={() => onMove(centre - OCTAVE)}>Lower</button>}
      {!all && !playing && <button onClick={() => onMove(centre + OCTAVE)}>Higher</button>}
      <button
        aria-pressed={pedal}
        onClick={() => onPedal(!pedal)}
      >
        Pedal
      </button>
      <button aria-pressed={playing} onClick={onPlay}>{playing ? 'Stop' : 'Play some Bach'}</button>
      <details className="credit">
        <summary>Credits</summary>
        <p>
          Piano recordings: Salamander Grand Piano by Alexander Holm, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.
          The piece is the Prelude in C major, BWV 846, by J. S. Bach.
        </p>
      </details>
    </div>
  )
}
