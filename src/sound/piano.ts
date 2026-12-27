/**
 * A playable piano: recorded notes, and which keys are down.
 *
 * Recordings: Salamander Grand Piano by Alexander Holm, CC BY 3.0. Every third
 * note is recorded; the ones between are the nearest one, played a little
 * faster or slower. Keys count from 1 (lowest A) to 88 (highest C).
 */
const RECORDED = Array.from({ length: 30 }, (_, i) => 1 + i * 3)
const NAMES = ['A', 'C', 'Ds', 'Fs']
const fileOf = (key: number) => {
  const step = (key - 1) / 3
  return `${NAMES[step % 4]}${Math.floor((key + 8) / 12)}`
}
const NO_DAMPER = 69 // the short strings above this ring on by themselves

/** `until` is when the key comes up, for notes planned ahead. */
type Voice = { source: AudioBufferSourceNode; gain: GainNode; key: number; until?: number }
const DAMP = 0.12 // seconds for a string to fall silent once its key is up

export class Piano {
  /** Keys that are down now, and how far each should be, 0 to 1. */
  readonly down = new Map<number, number>()
  sustain = false
  onKeys?: () => void

  private context?: AudioContext
  private output?: AudioNode
  private notes = new Map<number, { buffer: AudioBuffer; start: number }>()
  private loading?: Promise<void>
  private voices = new Set<Voice>()

  constructor(private folder: string) {}

  /** Browsers only allow sound after a tap or key press, so call this from one. */
  wake() {
    if (!this.context) {
      // Play on iPhones with the ring switch off, as other instruments do.
      const session = (navigator as { audioSession?: { type: string } }).audioSession
      if (session) session.type = 'playback'
      const context = (this.context = new AudioContext({ latencyHint: 'interactive' }))
      const limiter = new DynamicsCompressorNode(context, { threshold: -14, knee: 12, ratio: 5, attack: 0.003, release: 0.2 })
      const wet = new GainNode(context, { gain: 0.16 })
      const room = new ConvolverNode(context, { buffer: smallRoom(context) })
      const input = (this.output = new GainNode(context, { gain: 0.9 }))
      input.connect(limiter)
      input.connect(room).connect(wet).connect(limiter)
      limiter.connect(context.destination)
      // Phones may silence a page that is out of sight.
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) this.wake()
      })
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => {})
    return this.context
  }

  /** Fetch the recordings, middle of the keyboard first. */
  load() {
    this.loading ??= (async () => {
      const queue = RECORDED.toSorted((a, b) => Math.abs(a - 44) - Math.abs(b - 44))
      const decoder = new OfflineAudioContext(2, 1, 44100)
      const worker = async () => {
        for (let key = queue.shift(); key; key = queue.shift()) {
          const response = await fetch(`${this.folder}${fileOf(key)}.mp3`)
          if (!response.ok) throw new Error(`Sound ${fileOf(key)}: ${response.status}`)
          const buffer = await decoder.decodeAudioData(await response.arrayBuffer())
          this.notes.set(key, { buffer, start: beginning(buffer) })
        }
      }
      await Promise.all(Array.from({ length: 6 }, worker))
    })().catch((error) => {
      this.loading = undefined // so that a later try can succeed
      throw error
    })
    return this.loading
  }

  press(key: number, strength = 0.7) {
    if (key < 1 || key > 88) return
    this.down.set(key, 1)
    this.onKeys?.()
    this.silence(key, 0.03) // the same string cannot sound twice
    this.sound(key, strength)
  }

  /** Seconds, by the clock that the sound itself runs on. */
  get clock() {
    return this.context?.currentTime ?? 0
  }

  /**
   * Plan a note ahead of time. The browser then plays it exactly on time, even when
   * the page is in the background and gets little attention. Does not move the key.
   */
  plan(key: number, strength: number, at: number, until: number): Voice | undefined {
    const voice = this.sound(key, strength, at)
    if (!voice) return
    voice.until = until
    if (!this.sustain) this.damp(voice)
    return voice
  }

  /** Take back planned notes, and end the ones that sound. */
  cancel(voices: Voice[]) {
    for (const voice of voices) if (this.voices.has(voice)) this.end(voice, 0.08)
  }

  private damp({ source, gain, key, until }: Voice) {
    if (key >= NO_DAMPER) return
    const at = Math.max(until!, this.clock)
    gain.gain.setTargetAtTime(0, at, DAMP)
    source.stop(at + DAMP * 7)
  }

  private sound(key: number, strength: number, at = this.clock) {
    const nearest = [key, key - 1, key + 1, key - 2, key + 2].find((k) => this.notes.has(k))
    if (!this.context || !this.output || !nearest) return
    const { buffer, start } = this.notes.get(nearest)!
    const source = new AudioBufferSourceNode(this.context, { buffer, playbackRate: 2 ** ((key - nearest) / 12) })
    const gain = new GainNode(this.context, { gain: strength ** 1.6 })
    source.connect(gain).connect(this.output)
    source.start(at, start)
    const voice: Voice = { source, gain, key }
    this.voices.add(voice)
    source.onended = () => this.voices.delete(voice)
    if (this.voices.size > 64) this.end(this.voices.values().next().value!, 0.05)
    return voice
  }

  release(key: number) {
    if (!this.down.delete(key)) return
    this.onKeys?.()
    if (!this.sustain && key < NO_DAMPER) this.silence(key, DAMP)
  }

  setSustain(on: boolean) {
    this.sustain = on
    for (const voice of [...this.voices]) {
      if (voice.until !== undefined) {
        if (!on) this.damp(voice)
        else if (voice.until > this.clock) {
          voice.gain.gain.cancelScheduledValues(voice.until)
          voice.source.stop(voice.until + 60) // the recording ends before that
        }
      } else if (!on && !this.down.has(voice.key) && voice.key < NO_DAMPER) this.end(voice, 0.15)
    }
  }

  releaseAll() {
    for (const key of [...this.down.keys()]) this.release(key)
  }

  private silence(key: number, seconds: number) {
    for (const voice of [...this.voices]) if (voice.key === key) this.end(voice, seconds)
  }

  private end(voice: Voice, seconds: number) {
    const now = this.context!.currentTime
    voice.gain.gain.cancelScheduledValues(now)
    voice.gain.gain.setTargetAtTime(0, now, seconds)
    voice.source.stop(now + seconds * 7)
    this.voices.delete(voice)
  }
}

/** Recordings start with a little silence, which would feel slow. */
function beginning(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0)
  let i = 0
  while (i < data.length && Math.abs(data[i]) < 0.004) i++
  return Math.max(0, i / buffer.sampleRate - 0.002)
}

/** The sound of a small room: noise that dies away. */
function smallRoom(context: BaseAudioContext) {
  const length = Math.round(context.sampleRate * 0.9)
  const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: context.sampleRate })
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    let soft = 0
    for (let i = 0; i < length; i++) {
      soft += ((Math.random() * 2 - 1) * Math.exp((-6 * i) / length) - soft) * 0.35
      data[i] = soft
    }
  }
  return buffer
}

// --- A piece that plays by itself ------------------------------------------------

/** Johann Sebastian Bach, Prelude in C major, BWV 846: the first 19 bars, five notes each. */
const PRELUDE = `
C4 E4 G4 C5 E5 | C4 D4 A4 D5 F5 | B3 D4 G4 D5 F5 | C4 E4 G4 C5 E5 | C4 E4 A4 E5 A5 | C4 D4 F#4 A4 D5
B3 D4 G4 D5 G5 | B3 C4 E4 G4 C5 | A3 C4 E4 G4 C5 | D3 A3 D4 F#4 C5 | G3 B3 D4 G4 B4 | G3 Bb3 E4 G4 C#5
F3 A3 D4 A4 D5 | F3 Ab3 D4 F4 B4 | E3 G3 C4 G4 C5 | E3 F3 A3 C4 F4 | D3 F3 A3 C4 F4 | G2 D3 G3 B3 F4 | C3 E3 G3 C4 E4`

const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
/** 'A0' is key 1. */
export function keyNumber(name: string) {
  const [, letter, sign, octave] = /^([A-G])([#b]?)(\d)$/.exec(name)!
  return Number(octave) * 12 + SEMITONE[letter] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0) - 8
}

export type Step = { at: number; until: number; key: number; strength: number }

export function prelude(): Step[] {
  const sixteenth = 60 / 69 / 4
  const steps: Step[] = []
  const bars = PRELUDE.trim().split(/[|\n]/).map((bar) => bar.trim().split(/\s+/).map(keyNumber))
  bars.forEach((bar, b) => {
    const slower = b === bars.length - 1 ? 1.12 : 1
    for (let half = 0; half < 2; half++) {
      const begin = (b * 16 + half * 8) * sixteenth
      const order = [0, 1, 2, 3, 4, 2, 3, 4]
      order.forEach((n, i) => {
        // The two low notes stay down for the half bar, the others are let go.
        const at = begin + i * sixteenth * slower
        const until = n < 2 ? begin + 7.8 * sixteenth : at + sixteenth * 0.95
        steps.push({ at, until, key: bar[n], strength: (i === 0 ? 0.62 : 0.46) + 0.05 * Math.sin((b / 19) * Math.PI) + (n === 4 ? 0.04 : 0) })
      })
    }
  })
  const end = bars.length * 16 * sixteenth + 0.12
  for (const name of ['C2', 'C3', 'G3', 'C4', 'E4']) steps.push({ at: end, until: end + 3, key: keyNumber(name), strength: 0.5 })
  return steps
}

export type Performance = { stop: () => void; /** Seconds since the first note. */ time: () => number }

const AHEAD = 2.5 // seconds; browsers wake a page in the background only about once a second

/** Plays the steps on time, after `wait` seconds. */
export function perform(piano: Piano, steps: Step[], onEnd: () => void, wait = 0.3): Performance {
  const notes = steps.toSorted((a, b) => a.at - b.at)
  const moves = steps.flatMap((s) => [{ at: s.at, key: s.key, down: true }, { at: s.until, key: s.key, down: false }]).sort((a, b) => a.at - b.at || Number(a.down) - Number(b.down))
  const begin = piano.clock + wait
  const time = () => piano.clock - begin
  const planned: NonNullable<ReturnType<Piano['plan']>>[] = []
  let nextNote = 0
  let nextMove = 0
  const tick = () => {
    const now = time()
    for (; nextNote < notes.length && notes[nextNote].at <= now + AHEAD; nextNote++) {
      const { at, until, key, strength } = notes[nextNote]
      const voice = piano.plan(key, strength, begin + at, begin + until)
      if (voice) planned.push(voice)
    }
    const before = nextMove
    for (; nextMove < moves.length && moves[nextMove].at <= now; nextMove++) {
      const { key, down } = moves[nextMove]
      if (down) piano.down.set(key, 1)
      else piano.down.delete(key)
    }
    if (nextMove !== before) piano.onKeys?.()
    if (nextMove === moves.length) {
      clearInterval(timer)
      onEnd()
    }
  }
  const timer = setInterval(tick, 10)
  tick()
  return {
    stop() {
      clearInterval(timer)
      piano.cancel(planned)
      piano.releaseAll()
    },
    time,
  }
}
