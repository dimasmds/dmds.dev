import { useEffect, useRef } from 'react'
import { Keyboard, RED } from '../objects/keyboard'

/** The keyboard on the desk: its caps by hand or with the visitor's own keyboard, and its lights. */
export function useKeyboard(board: Keyboard | undefined, near: boolean, wake: () => AudioContext, onLights: () => void) {
  const changeLights = (way = 1) => {
    if (!board) return
    board.next(way)
    onLights()
  }
  const onCap = (number: number, down: boolean, slid?: boolean) => {
    if (down) board?.press(number, wake())
    else board?.release(number, wake())
    if (down && number === RED && !slid) changeLights()
  }
  const latest = useRef({ changeLights, onCap })
  latest.current = { changeLights, onCap }
  useEffect(() => {
    if (!near || !board) return
    const key = (e: KeyboardEvent) => {
      const number = Keyboard.numberOf(e.code)
      const down = e.type === 'keydown'
      // Escape and the arrows find the way through the room, Tab through the page.
      if (e.key === 'Escape' || e.key === 'Tab' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') return
      if (down && (e.ctrlKey || e.metaKey || e.altKey) && !/^(Control|Meta|Alt)/.test(e.code)) return
      if (/^(Space|Enter)$/.test(e.code) && (e.target as Element).closest?.('button:focus-visible')) return
      if (/^(Space|Quote|Slash|Backspace|ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/.test(e.code)) e.preventDefault()
      if (!number || e.repeat) return
      latest.current.onCap(number, down, true)
      if (down && e.key === 'ArrowUp') latest.current.changeLights(-1)
      if (down && e.key === 'ArrowDown') latest.current.changeLights(1)
    }
    const away = () => board.releaseAll()
    addEventListener('keydown', key)
    addEventListener('keyup', key)
    addEventListener('blur', away)
    return () => {
      removeEventListener('keydown', key)
      removeEventListener('keyup', key)
      removeEventListener('blur', away)
      away()
    }
  }, [near, board])
  return { onCap, changeLights }
}
