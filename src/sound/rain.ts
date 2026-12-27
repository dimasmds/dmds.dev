/** Rain on the window, made from noise. */
export class Rain {
  private playing?: { source: AudioBufferSourceNode; gain: GainNode }
  private buffer?: AudioBuffer

  start(context: AudioContext) {
    if (this.playing) return
    this.buffer ??= rainfall(context.sampleRate)
    const source = new AudioBufferSourceNode(context, { buffer: this.buffer, loop: true })
    const gain = new GainNode(context, { gain: 0 })
    source.connect(gain).connect(context.destination)
    gain.gain.setTargetAtTime(0.5, context.currentTime, 0.7)
    source.start()
    this.playing = { source, gain }
  }

  stop() {
    if (!this.playing) return
    const { source, gain } = this.playing
    const now = gain.context.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setTargetAtTime(0, now, 0.25)
    source.stop(now + 1.6)
    this.playing = undefined
  }
}

/** Ten seconds that can be repeated: a steady hiss, slow gusts, and single drops close by. */
function rainfall(rate: number) {
  const length = Math.round(rate * 10)
  const overlap = Math.round(rate * 1.2)
  const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: rate })
  for (let channel = 0; channel < 2; channel++) {
    const sound = new Float32Array(length + overlap)
    let low = 0, mid = 0, air = 0
    for (let i = 0; i < sound.length; i++) {
      const white = Math.random() * 2 - 1
      low += (white - low) * 0.02
      mid += (white - mid) * 0.22
      air += (mid - air) * 0.05
      const gust = 1 + 0.18 * Math.sin((i / length) * Math.PI * 2 * 3) * Math.sin((i / length) * Math.PI * 2)
      sound[i] = (low * 0.9 + (mid - air) * 0.2) * gust
    }
    for (let drop = 0; drop < 260; drop++) {
      const start = Math.floor(Math.random() * (length - rate * 0.05))
      const pitch = 900 + Math.random() * 2600
      const strength = 0.012 + 0.07 * Math.random() ** 3
      const short = 0.003 + Math.random() * 0.009
      for (let i = 0; i < rate * 0.05; i++) {
        const t = i / rate
        sound[start + i] += Math.sin(2 * Math.PI * pitch * (1 + t * 6) * t) * Math.exp(-t / short) * strength
      }
    }
    // The end runs over into the beginning, so no seam can be heard.
    const data = buffer.getChannelData(channel)
    for (let i = 0; i < length; i++) {
      const part = Math.min(1, i / overlap)
      data[i] = sound[i] * Math.sqrt(part) + (i < overlap ? sound[length + i] * Math.sqrt(1 - part) : 0)
    }
  }
  return buffer
}

/** Two soft notes for the console waking up, or going to sleep. */
export function chime(context: AudioContext, on: boolean) {
  const now = context.currentTime + 0.02
  for (const [i, pitch] of (on ? [392, 587.3] : [440, 293.7]).entries()) {
    const tone = new OscillatorNode(context, { type: 'sine', frequency: pitch })
    const gain = new GainNode(context, { gain: 0 })
    tone.connect(gain).connect(context.destination)
    gain.gain.setValueAtTime(0, now + i * 0.16)
    gain.gain.linearRampToValueAtTime(0.09, now + i * 0.16 + 0.03)
    gain.gain.setTargetAtTime(0, now + i * 0.16 + 0.05, 0.22)
    tone.start(now + i * 0.16)
    tone.stop(now + i * 0.16 + 1.8)
  }
}
