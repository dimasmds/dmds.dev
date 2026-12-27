import { useTexture } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { MathUtils, SRGBColorSpace } from 'three'
import { type Mark, OpenBook } from './openBook'
import type { Step } from '../sound/piano'
import type { RoomModel, SceneList } from '../room/roomModel'

/** Written by music/build.py. */
export type Page = {
  title: string
  film?: string
  composer?: string
  /** Contents: top, bottom and page number of each line, 0 to 1 from the top. */
  rows?: [number, number, number][]
  /** Start, end, key and strength of each note. */
  steps?: [number, number, number, number][]
  /** Time, place across the page and line of music. */
  marks?: [number, number, number][]
  /** Top and bottom of each line of music. */
  systems?: [number, number][]
}

export const spreadOf = (page: number) => Math.floor((page - 1) / 2)
export const stepsOf = (page: Page): Step[] => page.steps!.map(([at, until, key, strength]) => ({ at, until, key, strength }))

const LINE_END = 0.935

/** Where on the page the music is at a moment, moving evenly from note to note. */
function markAt({ marks, systems }: Page, number: number, time: number): Mark | null {
  let i = marks!.findIndex(([at]) => at > time)
  if (i === 0) i = 1 // about to begin
  const [at, x, row] = marks!.at(i < 0 ? -1 : i - 1)!
  const next = i < 0 ? null : marks![i]
  const goal = next ? (next[2] === row ? next[1] : LINE_END) : x
  const share = next ? MathUtils.clamp((time - at) / (next[0] - at), 0, 1) : 0
  const [top, bottom] = systems![row]
  return { page: number, x: x + (goal - x) * share, top, bottom }
}

type Props = {
  base: string
  model: RoomModel
  place: SceneList['music']
  pages: Page[]
  open: boolean
  page: number
  /** The page that is playing, and how far it is. */
  playing: { page: number; time: () => number } | null
}

export function MusicBook({ base, model, place, pages, open, page, playing }: Props) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const prints = useTexture(pages.map((_, i) => `${base}music/page-${i + 1}.webp`))
  const book = useMemo(() => {
    for (const print of prints) {
      print.colorSpace = SRGBColorSpace
      print.anisotropy = gl.capabilities.getMaxAnisotropy()
      print.needsUpdate = true
      gl.initTexture(print) // now, or the first turn of a page would stutter
    }
    return new OpenBook(prints, model.book.cover, place)
  }, [gl, model, place, prints])

  /** Only one of the two books is in the room, so that only that one can be tapped. */
  const swap = (shown: boolean) => {
    const { group } = model.book
    if (shown === !!book.root.parent) return
    if (shown) model.root.add(book.root)
    else model.root.add(group)
    ;(shown ? group : book.root).removeFromParent()
  }

  useEffect(() => invalidate(), [open, page, playing, invalidate, book])
  useEffect(() => () => {
    model.root.add(model.book.group)
    book.root.removeFromParent()
  }, [model, book])

  useFrame((_, delta) => {
    const mark = playing && pages[playing.page - 1].marks ? markAt(pages[playing.page - 1], playing.page, playing.time()) : null
    const moving = book.update(Math.min(delta, 0.05), { open, spread: spreadOf(page), mark })
    model.book.uniforms.uHeld.value = MathUtils.smoothstep(book.open, 0, 0.12)
    swap(book.showing)
    if (moving || mark) invalidate()
  })
  return null
}
