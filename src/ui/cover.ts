/** What the page shows while the room loads: nothing but a thin line (index.html). Then it fades, and the room is there. */

const cover = document.getElementById('cover')
const wait = (time: number) => new Promise((done) => setTimeout(done, time))

/** How much of the room is there, 0 to 1. */
export function fill(part: number) {
  cover?.style.setProperty('--part', part.toFixed(3))
  cover?.setAttribute('aria-valuenow', String(Math.round(part * 100)))
}

/** All is here, but the graphics card needs a few seconds. How many nobody knows, so the line slows down towards its end. */
export function linger() {
  cover?.classList.add('slow')
  fill(0.96)
}

/** Shows the room. Done as soon as it begins to be seen. */
export async function uncover() {
  if (!cover?.isConnected) return
  cover.classList.remove('slow')
  fill(1)
  await wait(350) // the line gets to its end
  cover.classList.add('gone')
  document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!.content = '#0b0d12'
  void wait(1300).then(() => cover.remove())
}
