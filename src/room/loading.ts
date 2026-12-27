import type { DataTexture, Loader } from 'three'
import { flight } from '../camera/flight'
import { LightLoader } from '../light/LightLoader'

/** How much of the room has arrived, 0 to 1. The model is about half of all bytes and one file. */
export const progress = { model: 0, light: 0, preparing: false, ready: false, failed: false, onChange: () => {} }
export function arrived(change: Partial<typeof progress>) {
  Object.assign(progress, change)
  progress.onChange()
}

// Phones have far less graphics memory, so they keep the light at half the width and height.
export const SMALL = Math.min(screen.width, screen.height) < 600

/** Waits until the camera stands still. */
export const quiet = () => new Promise<void>((done) => {
  const wait = () => (flight.active || document.hidden ? setTimeout(wait, 120) : requestIdleCallback ? requestIdleCallback(() => done(), { timeout: 400 }) : setTimeout(done, 30))
  wait()
})

/** Swap the light of the first look for the detailed one, a texture at a time while nothing moves. */
export async function refine(urls: string[], lights: DataTexture[][], stopped: () => boolean, onChange: () => void, loader: Loader<DataTexture[]> = new LightLoader()) {
  for (const [i, url] of urls.entries()) {
    await quiet()
    if (stopped()) return
    const detailed = await loader.loadAsync(url).catch(() => null)
    if (!detailed) continue // the small one does the job as well
    for (const [l, { image }] of detailed.entries()) {
      await quiet()
      if (stopped()) return
      const texture = lights[i][l]
      texture.dispose()
      texture.image = image
      texture.needsUpdate = true
      onChange()
    }
  }
}
