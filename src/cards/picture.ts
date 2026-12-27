import { CanvasTexture, type MeshStandardMaterial } from 'three'
import { findScreen, fitTo, type RoomModel } from '../room/roomModel'
import { drawFace } from './people'
import { type Card, type Column, COLUMNS, STAGES, table } from './table'

const FONT = '"Schibsted Grotesk Variable", system-ui, sans-serif'
const LOOKS = {
  light: { back: '#fff', ink: '#283136', soft: '#667078', edge: '#dfe3e5', card: '#fff', tint: 0.1 },
  dark: { back: '#1b2328', ink: '#e4e9eb', soft: '#9aa6ad', edge: '#344047', card: '#263037', tint: 0.15 },
}
const COLOURS: Record<Column, string> = { triage: '#8a9399', notnow: '#8d9599', thinking: '#a585ee', brewing: '#e39a33', review: '#e2704a', done: '#58a868' }
const [WIDE, HIGH] = [1440, 900]

/** The card table as it is seen from the room, on the lid of the MacBook. Laid out like cards.css. */
export class TablePicture {
  private readonly context: CanvasRenderingContext2D
  private readonly texture: CanvasTexture
  private drawn = ''

  constructor(private readonly model: RoomModel) {
    const canvas = document.createElement('canvas')
    canvas.width = WIDE
    canvas.height = HIGH
    this.context = canvas.getContext('2d')!
    this.texture = new CanvasTexture(canvas)
  }

  /** On the lid with it. */
  show() {
    const material = findScreen(this.model, 'mb_screen')!.material as MeshStandardMaterial
    if (material.emissiveMap === this.texture) return
    fitTo(material.emissiveMap, this.texture)
    material.emissiveMap = this.texture
  }

  /** Says whether it looks different now. */
  draw(day: boolean, lettering: boolean) {
    const state = `${table.version}/${day}/${lettering}`
    if (state === this.drawn) return false
    this.drawn = state
    const c = this.context
    const look = LOOKS[day ? 'light' : 'dark']
    const box = (x: number, y: number, w: number, h: number, colour: string, part = 1, round = 0) => {
      c.globalAlpha = part
      c.fillStyle = colour
      c.beginPath()
      c.roundRect(x, y, w, h, round)
      c.fill()
      c.globalAlpha = 1
    }
    const text = (words: string, x: number, y: number, size: number, colour = look.ink, weight = 400) => {
      c.font = `${weight} ${size}px ${FONT}`
      c.fillStyle = colour
      c.fillText(words, x, y)
      return c.measureText(words).width
    }
    const lines = (words: string, wide: number, size: number) => {
      c.font = `400 ${size}px ${FONT}`
      return words.split(' ').reduce<string[]>((all, word) => {
        const longer = `${all.at(-1)} ${word}`
        if (all.length && c.measureText(longer).width <= wide) all[all.length - 1] = longer
        else all.push(word)
        return all
      }, [])
    }
    const card = (it: Card, x: number, y: number, w: number, outlined = false) => {
      const title = lines(it.title, w - 74, 18)
      const h = 48 + 24 * title.length + (it.remark ? 24 : 0)
      if (outlined) box(x - 1, y - 1, w + 2, h + 2, look.edge, 1, 7)
      box(x, y, w, h, look.card, 1, 6)
      title.forEach((line, i) => text(line, x + 16, y + 28 + 24 * i, 18))
      text(`${it.about} · ${it.on}`, x + 16, y + 30 + 24 * title.length, 15.5, look.soft)
      if (it.remark) text(it.remark, x + 16, y + 54 + 24 * title.length, 15.5, COLOURS[it.column])
      drawFace(c, it.who, x + w - 42, y + 12, 30)
      return h
    }
    const heading = (column: Column, x: number, y: number) => text(`(${table.within(column).length})`, x + text(COLUMNS[column], x, y, 19, look.ink, 600) + 7, y, 19, look.soft)
    const aside = (column: Column, y: number, h: number) => {
      box(WIDE - 64, y, 64, h, look.back)
      box(WIDE - 64, y, 64, h, COLOURS[column], look.tint)
      box(WIDE - 7, y, 7, h, COLOURS[column])
      c.save()
      c.translate(WIDE - 42, y + 22)
      c.rotate(Math.PI / 2)
      text(COLUMNS[column].toUpperCase(), text(`(${table.within(column).length})`, 0, 0, 15.5, look.soft) + 9, 0, 15.5, look.ink, 600)
      c.restore()
    }

    c.textBaseline = 'alphabetic'
    box(0, 0, WIDE, HIGH, look.back)
    text('Platform, coffee & robots', 32, 34, 17, look.ink, 600)
    box(0, 54, WIDE, 1.5, look.edge)
    const title = text('What’s cooking', 32, 110, 40, look.ink, 650)
    box(58 + title, 76, 138, 46, '#2b6fce', 1, 8)
    text('+  Add a card', 76 + title, 105, 18, '#fff')
    box(0, 146, WIDE, 1.5, look.edge)
    heading('triage', 32, 184)
    table.within('triage').slice(0, 4).forEach((it, i) => card(it, 32 + i * 330, 202, 318, true))
    aside('notnow', 147, 183)
    box(0, 330, WIDE, 1.5, look.edge)
    const w = (WIDE - 64 - 32 - 18 - 28) / 3
    STAGES.forEach((column, i) => {
      const x = 32 + i * (w + 14)
      let y = 408
      const heights = table.within(column).slice(0, 4).map((it) => 48 + 24 * lines(it.title, w - 24 - 74, 18).length + (it.remark ? 24 : 0))
      const h = Math.max(215, y - 354 + heights.reduce((sum, n) => sum + n + 9, 0) + 4)
      box(x, 354, w, h, COLOURS[column], look.tint, 6)
      box(x, 354, w, 6, COLOURS[column], 1, 3)
      heading(column, x + 18, 392)
      for (const it of table.within(column).slice(0, 4)) y += card(it, x + 12, y, w - 24) + 9
    })
    aside('done', 331, HIGH - 331)
    this.texture.needsUpdate = true
    return true
  }
}
