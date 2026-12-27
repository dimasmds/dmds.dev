import { useCallback, useEffect, useMemo, useState } from 'react'
import { type Page, spreadOf, stepsOf } from '../objects/MusicBook'
import { quiet } from '../room/loading'
import { perform, type Performance, Piano, prelude, type Step } from '../sound/piano'
import { pathOf } from '../things'

/** What the piano is playing by itself. `page` is 0 for the piece that is not in the book. */
type Piece = { page: number; time: () => number; stop: () => void }

/** The piano, and the book on it that it can play from. */
export function useMusic(base: string, pages: Page[], onPlay: () => void) {
  const piano = useMemo(() => new Piano(`${base}sound/`), [base])
  const [piece, setPiece] = useState<Piece | null>(null)
  const [pedal, setPedal] = useState(false)
  const [broken, setBroken] = useState(false) // its sound did not load
  const [page, setPage] = useState(1)
  const [close, setClose] = useState(false) // one page instead of the whole book
  const [wanted, setWanted] = useState(false) // the book, not before someone comes near the piano

  const stop = useCallback(() => {
    piece?.stop()
    setPiece(null)
  }, [piece])
  useEffect(() => () => piece?.stop(), [piece])

  const holdPedal = useCallback((on: boolean) => {
    piano.setSustain(on)
    setPedal(on)
  }, [piano])

  /** The visitor goes to another view. */
  const follow = useCallback((view: string) => {
    if (!piece) piano.releaseAll() // or keep playing on the way
    if (view === 'Book' && piece?.page) setPage(piece.page)
    setClose(false)
    if (!pathOf(view).includes('Piano')) return
    if (view === 'Book') setWanted(true)
    else setTimeout(() => void quiet().then(() => setWanted(true)), 200) // not on the way there
    piano.wake()
    setBroken(false)
    piano.load().catch(() => setBroken(true))
  }, [piano, piece])

  const play = (number: number, steps: Step[], wait?: number) => {
    piece?.stop()
    onPlay()
    piano.releaseAll()
    piano.wake()
    let stopped = false
    let performance: Performance | null = null
    const playing: Piece = {
      page: number,
      time: () => performance?.time() ?? -1,
      stop() {
        stopped = true
        performance?.stop()
      },
    }
    setPiece(playing)
    piano.load().then(() => {
      // It may have been stopped while the sound was still loading.
      if (!stopped) performance = perform(piano, steps, () => setPiece((p) => (p === playing ? null : p)), wait)
    }, () => {
      setPiece(null)
      setBroken(true)
    })
  }
  const playPage = (number: number) => {
    setPage(number)
    const turns = spreadOf(number) !== spreadOf(page)
    play(number, stepsOf(pages[number - 1]), turns ? 1.3 : 0.5)
  }

  const first = spreadOf(page) * 2 + 1
  const [before, after] = close ? [page - 1, page + 1] : [first - 1, first + 2]
  const turnTo = (number: number) => {
    if (number >= 1 && number <= pages.length) setPage(number)
  }

  return {
    piano, piece, pedal, broken, stop, holdPedal, follow, playPage,
    playPrelude: () => play(0, prelude()),
    book: {
      page, close, wanted, before, after, turnTo,
      canTurn: (way: number) => (way < 0 ? before >= 1 : after <= pages.length),
      turn: (way: number) => turnTo(way < 0 ? before : after),
      /** From the whole of it to one page. */
      zoomTo(number?: number) {
        if (number) setPage(number)
        setClose(true)
      },
      zoomOut: () => setClose(false),
      /** The pages in view that can be played. */
      playable: (close ? [page] : [first, first + 1]).filter((n) => pages[n - 1].steps),
    },
  }
}
