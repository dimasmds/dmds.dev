/** Stations of Bandung, each with the stream it gives to everyone. Going up the dial, and round again. */
export const STATIONS = [
  { name: 'Ardan', at: '105.9', url: 'https://stream.rcs.revma.com/ugpyzu9n5k3vv', volume: 0.42 },
  { name: 'K-Lite', at: '107.1', url: 'https://svara-stream.radioddns.net/bandung_klitefm_acc', volume: 0.6 },
  { name: 'Cakra', at: '90.5', url: 'https://stream.rcs.revma.com/chuzgcqd6k3vv', volume: 0.5 },
  { name: 'B Radio', at: '95.6', url: 'https://stream.rcs.revma.com/9yp8b9pd6k3vv', volume: 0.42 },
  { name: 'RRI Pro 2', at: '96.0', url: 'https://stream-node0.rri.co.id/streaming/15/9015/rribandungpro2.mp3', volume: 0.9 },
]

export type RadioState = 'off' | 'tuning' | 'on' | 'lost'

const PATIENCE = 15_000 // milliseconds to wait for a station
const SEARCH = 900 // at least this long there is only noise, as there should be
const STEADY = 10_000 // after that a station counts as found

/** The radio in the speaker on the piano. */
export class Radio {
  state: RadioState = 'off'
  station = 0
  onChange?: () => void
  // One for all stations: phones only let an element play by itself that was started by a tap before.
  private readonly sound = Object.assign(new Audio(), { preload: 'none' })
  private readonly noise = new Noise()
  private timers: number[] = []
  private failed = 0
  private context?: AudioContext
  private began = 0
  private waiting = 0

  constructor() {
    this.sound.addEventListener('playing', () => {
      clearTimeout(this.waiting)
      if (this.state === 'tuning') this.heard()
    })
    // The connection got lost.
    this.sound.addEventListener('waiting', () => {
      clearTimeout(this.waiting)
      if (this.state === 'on') this.waiting = window.setTimeout(() => this.lose(), PATIENCE)
    })
    for (const name of ['error', 'ended'] as const) this.sound.addEventListener(name, () => this.lose())
    // Someone else paused it: the lock screen, or a call.
    this.sound.addEventListener('pause', () => this.state === 'on' && !this.sound.ended && !this.sound.error && this.stop())
  }

  get playing() {
    return this.state === 'on' || this.state === 'tuning'
  }

  /** On, then to the next station, and off after the last one. */
  next(context: AudioContext) {
    this.failed = 0
    if (!this.playing) this.tune(this.station, context)
    else if (this.station + 1 < STATIONS.length) this.tune(this.station + 1, context)
    else {
      this.stop()
      this.station = 0
    }
  }

  stop() {
    this.rest('off')
  }

  private tune(station: number, context: AudioContext) {
    this.clear()
    this.context = context
    this.station = station
    const { url, volume } = STATIONS[station]
    this.turn('tuning')
    this.noise.start(context)
    this.began = performance.now()
    this.sound.volume = volume
    this.sound.src = url
    this.later(PATIENCE, () => this.lose())
    this.sound.play().catch((e: DOMException) => {
      // Some phones count a tap only when it is over.
      if (e.name === 'NotAllowedError') addEventListener('click', () => this.state === 'tuning' && void this.sound.play().catch(() => {}), { once: true })
    })
  }

  private heard() {
    this.clear()
    this.later(Math.max(0, SEARCH - (performance.now() - this.began)), () => {
      this.noise.stop()
      this.turn('on')
      this.later(STEADY, () => (this.failed = 0))
      this.announce()
    })
  }

  /** This one is not on the air: try the others, once each. */
  private lose() {
    if (!this.playing) return
    if (++this.failed >= STATIONS.length) return this.rest('lost')
    this.clear()
    this.station = (this.station + 1) % STATIONS.length
    this.turn('tuning')
    this.later(400, () => this.tune(this.station, this.context!))
  }

  private rest(state: RadioState) {
    this.clear()
    this.noise.stop()
    this.turn(state)
    this.sound.pause()
    this.sound.removeAttribute('src')
    this.sound.load() // otherwise it goes on in secret
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = null
  }

  /** On the lock screen of a phone. */
  private announce() {
    if (!('mediaSession' in navigator)) return
    const { name, at } = STATIONS[this.station]
    navigator.mediaSession.metadata = new MediaMetadata({ title: name, artist: `${at} FM Bandung` })
  }

  private turn(state: RadioState) {
    this.state = state
    this.onChange?.()
  }

  private later(time: number, then: () => void) {
    this.timers.push(window.setTimeout(then, time))
  }

  private clear() {
    this.timers.forEach(clearTimeout)
    clearTimeout(this.waiting)
    this.timers = []
  }
}

/** What is between two stations: a hiss, some crackle, and a whistle that wanders. */
class Noise {
  private playing?: { sources: AudioScheduledSourceNode[]; gain: GainNode }
  private buffer?: AudioBuffer

  start(context: AudioContext) {
    if (this.playing) return
    this.buffer ??= crackle(context.sampleRate)
    const now = context.currentTime
    const gain = new GainNode(context, { gain: 0 })
    const small = new BiquadFilterNode(context, { type: 'bandpass', frequency: 1500, Q: 0.6 }) // the sound of a small speaker
    const hiss = new AudioBufferSourceNode(context, { buffer: this.buffer, loop: true })
    const whistle = new OscillatorNode(context, { frequency: 700 })
    const thin = new GainNode(context, { gain: 0.035 })
    for (let i = 1; i < 40; i++) whistle.frequency.linearRampToValueAtTime(350 + Math.random() * 1700, now + i * (0.3 + Math.random() * 0.1))
    hiss.connect(small)
    whistle.connect(thin).connect(small)
    small.connect(gain).connect(context.destination)
    gain.gain.setTargetAtTime(0.16, now, 0.05)
    hiss.start()
    whistle.start()
    this.playing = { sources: [hiss, whistle], gain }
  }

  stop() {
    if (!this.playing) return
    const { sources, gain } = this.playing
    const now = gain.context.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setTargetAtTime(0, now, 0.12)
    for (const source of sources) source.stop(now + 0.9)
    this.playing = undefined
  }
}

function crackle(rate: number) {
  const length = rate * 3
  const buffer = new AudioBuffer({ length, sampleRate: rate })
  const data = buffer.getChannelData(0)
  let pop = 0
  for (let i = 0; i < length; i++) {
    if (Math.random() < 14 / rate) pop = 1
    pop *= 0.996
    const swell = 0.75 + 0.25 * Math.sin((i / length) * Math.PI * 2 * 4)
    data[i] = (Math.random() * 2 - 1) * (0.5 * swell + pop * 0.5)
  }
  return buffer
}
