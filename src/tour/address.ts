import { VIEWS } from '../things'

/** The address and the browser's Back button follow along: #books, or #monitor-direviu for a page on the monitor. */
export const viewInUrl = () => Object.keys(VIEWS).find((v) => v.toLowerCase() === location.hash.slice(1).split('-')[0]) ?? 'Room'

export function remember(view: string) {
  if (view === viewInUrl()) return
  try {
    history.pushState(null, '', view === 'Room' ? location.pathname + location.search : `#${view.toLowerCase()}`)
  } catch {
    // Not allowed where the page is shown inside another one. Everything else still works.
  }
}
