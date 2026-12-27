/** Draws the diagrams in a text shortly before they come into view. Until then, and if that fails, their source is there. */
export function drawDiagrams(within: HTMLElement) {
  const watcher = new IntersectionObserver((seen) => {
    for (const { target, isIntersecting } of seen) {
      if (!isIntersecting) continue
      watcher.unobserve(target)
      void import('./diagrams').then(({ draw }) => draw(target as HTMLElement)).catch(() => {})
    }
  }, { rootMargin: '800px' })
  for (const it of within.querySelectorAll('pre.diagram')) watcher.observe(it)
  return () => watcher.disconnect()
}
