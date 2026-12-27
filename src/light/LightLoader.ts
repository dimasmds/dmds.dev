import {
  DataTexture, FileLoader, LinearFilter, LinearSRGBColorSpace, Loader, type PixelFormat, RGBFormat, UnsignedInt5999Type,
} from 'three'
import type { LightJob, LightResult } from './unpackLight'

/** Unpacking dozens of pictures takes long, so several threads share the work. */
class Workers {
  private idle: Worker[] = []
  private all: Worker[] = []
  /** Threads that have not reported for work yet. */
  private starting = 0
  private queue: { job: LightJob; done: (result: LightResult) => void }[] = []
  private waiting = new Map<number, (result: LightResult) => void>()
  private most = Math.min(6, Math.max(2, (navigator.hardwareConcurrency || 4) - 2))
  private count = 0
  /** Set when threads are not allowed here; then the page does the work itself. */
  private alone = false

  run(job: Omit<LightJob, 'id'>) {
    return new Promise<LightResult>((done) => {
      this.queue.push({ job: { ...job, id: this.count++ }, done })
      this.next()
    })
  }

  private start() {
    this.starting++
    let ready = false
    const failed = () => {
      if (ready) return
      ready = true
      this.starting--
      // Without a single thread there is still a way, only slower.
      if (!this.starting && this.all.every((w) => w === worker)) void this.byMyself()
      this.all = this.all.filter((w) => w !== worker)
    }
    let worker: Worker
    try {
      worker = new Worker(new URL('./light.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      this.starting--
      this.alone = true
      void this.byMyself()
      return
    }
    this.all.push(worker)
    worker.onerror = failed
    worker.onmessage = ({ data }: MessageEvent<LightResult | 'ready'>) => {
      if (data === 'ready') {
        ready = true
        this.starting--
      } else {
        this.waiting.get(data.id)?.(data)
        this.waiting.delete(data.id)
      }
      this.idle.push(worker)
      this.next()
    }
  }

  private async byMyself() {
    this.alone = true
    const { unpack } = await import('./unpackLight')
    for (let next = this.queue.shift(); next; next = this.queue.shift()) {
      const { job, done } = next
      try {
        done({ id: job.id, ...(await unpack(job)) })
      } catch (error) {
        done({ id: job.id, width: 0, height: 0, error: String(error) })
      }
      await new Promise((r) => setTimeout(r)) // let the page breathe
    }
  }

  private next() {
    if (this.alone) return void this.byMyself()
    while (this.queue.length && this.idle.length) {
      const { job, done } = this.queue.shift()!
      this.waiting.set(job.id, done)
      this.idle.pop()!.postMessage(job, { transfer: [job.buffer] })
    }
    while (this.starting < this.queue.length && this.all.length < this.most && !this.alone) this.start()
    // All done: give the memory back.
    if (!this.queue.length && !this.waiting.size && !this.starting) {
      for (const worker of this.all.splice(0)) worker.terminate()
      this.idle = []
    }
  }
}
const workers = new Workers()

/** Loads a picture of baked light: one texture for each layer in it. */
class LayersLoader extends Loader<DataTexture[]> {
  protected layers = 1

  load(url: string, onLoad: (textures: DataTexture[]) => void, onProgress?: (event: ProgressEvent) => void, onError?: (error: unknown) => void) {
    const files = new FileLoader(this.manager).setPath(this.path).setResponseType('arraybuffer').setRequestHeader(this.requestHeader)
    // Counts as loading until it is unpacked, not only until it has arrived.
    const unpacking = `${url}#unpack`
    this.manager.itemStart(unpacking)
    const fail = (error: unknown) => {
      this.manager.itemError(unpacking)
      this.manager.itemEnd(unpacking)
      onError?.(error)
    }
    files.load(url, (buffer) => {
      void workers.run({ buffer: buffer as ArrayBuffer, layers: this.layers }).then(({ data, width, height, error }) => {
        if (error || !data) return fail(new Error(`${url}: ${error}`))
        const size = width * height
        onLoad(Array.from({ length: this.layers }, (_, i) => {
          const texture = new DataTexture(data.subarray(i * size, (i + 1) * size), width, height, RGBFormat as PixelFormat, UnsignedInt5999Type)
          texture.colorSpace = LinearSRGBColorSpace
          texture.minFilter = texture.magFilter = LinearFilter
          texture.needsUpdate = true
          return texture
        }))
        this.manager.itemEnd(unpacking)
      })
    }, onProgress, fail)
  }
}

/** Light on an object: straight from the lamp, lamp light that bounced, and the rest of the room. */
export class LightLoader extends LayersLoader {
  protected layers = 3
}

/** What shiny surfaces reflect: the lamp's light, and the rest of the room. */
export class ProbeLoader extends LayersLoader {
  protected layers = 2
}

/** Daylight, for objects as well as for what shiny surfaces reflect. */
export class DayLoader extends LayersLoader {}

/** What the walls give back of a low sun, and of a high one. */
export class SunLoader extends LayersLoader {
  protected layers = 2
}
