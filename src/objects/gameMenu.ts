import { CanvasTexture, Color, type Mesh, type MeshStandardMaterial, type Texture } from 'three'
import { findScreen, fitTo, type RoomModel } from '../room/roomModel'
import { roomTime } from '../roomTime'
import type { Item } from '../things'

const [WIDTH, HEIGHT] = [1280, 720]
/** On the sheet of covers in the model: four in a row, the coloured band on top left out. */
const COVER = { width: 540, height: 684, band: 58, across: 4 }
const TILE = 176
const GAP = 22
const LEFT = 150
const TOP = 190
/** For each game, the colours behind the menu. */
const MOOD = [['#5a0f0d', '#140404'], ['#0c4a3a', '#04120f'], ['#1c5566', '#06131a'], ['#8a3c1c', '#1c0a06'], ['#99500f', '#1d0c03'], ['#7a1220', '#14040a'], ['#4a0a18', '#0a0207']]
const FONT = 'system-ui, sans-serif'

type Game = Pick<Item, 'title' | 'note'>

/** What the monitor shows once the console is on: the games from the shelf, side by side. */
export class GameMenu {
  selected = 0
  private on = false
  private since = 0
  /** Glides after `selected`. */
  private at = 0
  private readonly context: CanvasRenderingContext2D
  private readonly texture: CanvasTexture
  private readonly screen: { material: MeshStandardMaterial; map: Texture | null; mesh: Mesh }
  private readonly light?: { material: MeshStandardMaterial; colour: Color; strength: number }
  private readonly sheet?: Texture | null

  constructor(model: RoomModel, private games: Game[]) {
    const find = (name: string) => findScreen(model, name)
    const mesh = find('mon_screen')!
    const material = mesh.material as MeshStandardMaterial
    this.screen = { mesh, material, map: material.emissiveMap }
    const lamp = find('ps4_light')?.material as MeshStandardMaterial | undefined
    // Kept with the material, as this may run twice.
    if (lamp) this.light = lamp.userData.light ??= { material: lamp, colour: lamp.emissive.clone(), strength: lamp.emissiveIntensity }
    this.sheet = (find('game_cover')?.material as MeshStandardMaterial | undefined)?.map
    const canvas = document.createElement('canvas')
    canvas.width = WIDTH
    canvas.height = HEIGHT
    this.context = canvas.getContext('2d')!
    this.texture = new CanvasTexture(canvas)
    fitTo(material.emissiveMap, this.texture)
    this.shine()
  }

  /** A sharper one may come later. */
  private get covers() {
    return this.sheet?.image as CanvasImageSource | undefined
  }

  /** The light on the console: orange while it sleeps, as the real one. */
  private shine() {
    if (!this.light) return
    const { material, colour, strength } = this.light
    if (this.on) material.emissive.copy(colour)
    else material.emissive.set('#ff7a1f')
    material.emissiveIntensity = strength * (this.on ? 2 : 0.7)
  }

  /** What the monitor shows while the console is off. */
  rest(picture: Texture) {
    const { material, map } = this.screen
    fitTo(map, picture)
    this.screen.map = picture
    if (!this.on) material.emissiveMap = picture
  }

  turn(on: boolean) {
    if (on === this.on) return
    this.on = on
    this.since = 0
    this.screen.material.emissiveMap = on ? this.texture : this.screen.map
    this.shine()
    if (on) this.draw()
  }

  /** The game that is drawn at a place on the screen, from its texture coordinates. */
  gameAt(mesh: unknown, u: number, v: number) {
    if (!this.on || mesh !== this.screen.mesh) return null
    const [x, y] = [u * WIDTH, v * HEIGHT]
    const i = this.games.findIndex((_, i) => {
      const { left, size } = this.tile(i)
      return x > left && x < left + size && y > TOP && y < TOP + size * 1.16
    })
    return i < 0 ? null : i
  }

  private tile(i: number) {
    const shift = Math.max(0, this.at - 2.6) * (TILE + GAP)
    const near = Math.max(0, 1 - Math.abs(i - this.at))
    const wide = TILE * (1 + 0.42 * near)
    // Those after the large one make room for it.
    const past = Math.min(1, Math.max(0, i - this.at))
    return { left: LEFT - shift + i * (TILE + GAP) + past * TILE * 0.42, size: wide, near }
  }

  /** Move on a little. Says whether there is more to come. */
  step(seconds: number) {
    if (!this.on) return false
    const waking = this.since < 2.2
    const gliding = Math.abs(this.at - this.selected) > 0.002
    if (!waking && !gliding) return false
    this.since += seconds
    this.at = gliding ? this.at + (this.selected - this.at) * Math.min(1, seconds * 9) : this.selected
    this.draw()
    return true
  }

  private draw() {
    const c = this.context
    const part = (from: number, to: number) => Math.min(1, Math.max(0, (this.since - from) / (to - from))) ** 2
    c.globalAlpha = 1
    c.fillStyle = '#000'
    c.fillRect(0, 0, WIDTH, HEIGHT)
    // Waking up: one soft light that widens.
    const glow = part(0.1, 0.8) * (1 - part(1, 1.5))
    if (glow > 0) {
      const light = c.createRadialGradient(WIDTH / 2, HEIGHT / 2, 0, WIDTH / 2, HEIGHT / 2, 120 + 500 * part(0.1, 1.5))
      light.addColorStop(0, `rgba(120, 170, 255, ${0.75 * glow})`)
      light.addColorStop(1, 'rgba(20, 40, 120, 0)')
      c.fillStyle = light
      c.fillRect(0, 0, WIDTH, HEIGHT)
    }
    const shown = part(1.1, 1.8)
    if (shown > 0) {
      const [low, high] = [Math.floor(this.at), Math.ceil(this.at)]
      for (const [i, strength] of [[low, 1], [high, this.at - low]] as const) {
        c.globalAlpha = shown * strength
        const back = c.createLinearGradient(0, 0, WIDTH * 0.5, HEIGHT)
        back.addColorStop(0, MOOD[i % MOOD.length][0])
        back.addColorStop(1, MOOD[i % MOOD.length][1])
        c.fillStyle = back
        c.fillRect(0, 0, WIDTH, HEIGHT)
      }
      c.globalAlpha = shown
      c.fillStyle = '#ffffffd0'
      c.font = `500 26px ${FONT}`
      c.textBaseline = 'alphabetic'
      c.fillText('Games', LEFT, 96)
      c.textAlign = 'right'
      c.fillText(roomTime.text, WIDTH - 90, 96)
      c.textAlign = 'left'
      this.games.forEach((_, i) => {
        const { left, size, near } = this.tile(i)
        c.globalAlpha = shown * (0.62 + 0.38 * near) * Math.min(1, Math.max(0, (left + 60) / 120))
        c.save()
        c.beginPath()
        c.roundRect(left, TOP, size, size * 1.16, 10)
        c.fillStyle = '#ffffff20'
        c.fill()
        c.clip()
        const { width, height, band, across } = COVER
        const part = Number((this.covers as { width?: number } | undefined)?.width ?? 0) / (width * across) // in case the sheet was made smaller
        if (this.covers && part) c.drawImage(this.covers, (i % across) * width * part, (Math.floor(i / across) * height + band) * part, width * part, (height - band) * part, left, TOP, size, size * 1.16)
        c.restore()
        if (near > 0.4) {
          c.globalAlpha = shown * (near - 0.4) / 0.6
          c.strokeStyle = '#fff'
          c.lineWidth = 4
          c.beginPath()
          c.roundRect(left - 7, TOP - 7, size + 14, size * 1.16 + 14, 15)
          c.stroke()
        }
      })
      const game = this.games[Math.round(this.at)]
      c.globalAlpha = shown * Math.max(0, 1 - 2.4 * Math.abs(this.at - Math.round(this.at)))
      c.fillStyle = '#fff'
      c.font = `600 44px ${FONT}`
      c.fillText(game.title, LEFT, 572)
      c.fillStyle = '#ffffffb0'
      c.font = `400 26px ${FONT}`
      c.fillText(game.note, LEFT, 614)
    }
    c.globalAlpha = 1
    this.texture.needsUpdate = true
  }
}

/** The console and its controller stand among the games. */
export const isConsole = (object: string, item: number) => object === 'd_games' && item >= 8
export const gamesOf = (items: Item[]) => items.filter((it) => it.front)
