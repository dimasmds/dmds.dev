import { CanvasTexture, type MeshStandardMaterial } from 'three'
import { findScreen, fitTo, type RoomModel } from '../room/roomModel'

type Head = { cols: number; rows: number; fps: number; glyphs: string; colours: string[]; takes: number[] }

const [WIDE, HIGH] = [10, 20] // pixels of a cell
const HOLD = 4 // seconds to look at the finished picture

/**
 * What the ThinkPad shows: Omarchy's screensaver, recorded by tools/record_screensaver.py. That also
 * describes the file.
 */
export class Screensaver {
  private readonly cells: Uint8Array
  private readonly context: CanvasRenderingContext2D
  private readonly texture: CanvasTexture
  private take = 0
  private frame = 0
  private held = 0

  static async load(url: string, model: RoomModel) {
    const file = await fetch(url)
    if (!file.ok || !file.body) throw new Error(`${url}: ${file.status}`)
    const data = new Uint8Array(await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    const end = data.indexOf(10)
    return new Screensaver(JSON.parse(new TextDecoder().decode(data.subarray(0, end))), data.subarray(end + 1), model)
  }

  private constructor(private readonly head: Head, private readonly body: Uint8Array, model: RoomModel) {
    this.cells = new Uint8Array(2 * head.cols * head.rows)
    const canvas = document.createElement('canvas')
    canvas.width = head.cols * WIDE
    canvas.height = head.rows * HIGH
    this.context = canvas.getContext('2d')!
    this.context.font = `${HIGH * 0.8}px ui-monospace, 'DejaVu Sans Mono', monospace`
    this.context.textAlign = 'center'
    this.context.textBaseline = 'middle'
    this.texture = new CanvasTexture(canvas)
    this.start(0)
    while (this.frame < head.takes[0]) this.draw() // the logo, until someone comes near
    const material = findScreen(model, 'tp_screen')!.material as MeshStandardMaterial
    fitTo(material.emissiveMap, this.texture)
    material.emissiveMap = this.texture
  }

  get fps() {
    return this.head.fps
  }

  private start(take: number) {
    this.take = take
    this.frame = this.held = 0
    this.cells.fill(0)
    this.context.fillStyle = '#000'
    this.context.fillRect(0, 0, this.context.canvas.width, this.context.canvas.height)
  }

  /** On to another effect. */
  next() {
    this.start((this.take + 1) % this.head.takes.length)
  }

  /** One frame further. Says whether there is something new to see. It rests on the logo unless it is watched. */
  step(watched: boolean) {
    if (this.frame === this.head.takes[this.take]) {
      if (!watched || ++this.held < HOLD * this.head.fps) return false
      this.next()
    }
    this.draw()
    return true
  }

  /** Draws the cells that are different in the next frame. */
  private draw() {
    const { cols, glyphs, colours, takes } = this.head
    const { cells, context: c } = this
    const count = cells.length / 2
    const at = (takes.slice(0, this.take).reduce((sum, n) => sum + n, 0) + this.frame++) * cells.length
    for (let i = 0; i < count; i++) {
      const [glyph, colour] = [this.body[at + i], this.body[at + count + i]]
      if (!glyph && !colour) continue
      cells[i] ^= glyph
      cells[count + i] ^= colour
      const [x, y] = [(i % cols) * WIDE, Math.floor(i / cols) * HIGH]
      c.fillStyle = '#000'
      c.fillRect(x, y, WIDE, HIGH)
      const sign = glyphs[cells[i]]
      if (sign === ' ') continue
      c.fillStyle = colours[cells[count + i]]
      // Blocks are drawn as such, so that they touch.
      if (sign === '█') c.fillRect(x, y, WIDE, HIGH)
      else if (sign === '▀') c.fillRect(x, y, WIDE, HIGH / 2)
      else if (sign === '▄') c.fillRect(x, y + HIGH / 2, WIDE, HIGH / 2)
      else c.fillText(sign, x + WIDE / 2, y + HIGH / 2)
    }
    this.texture.needsUpdate = true
  }
}
