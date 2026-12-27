import { Component, type ReactNode, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { DefaultLoadingManager } from 'three'
import { App } from './App'
import { arrived, progress } from './room/loading'
import { fill, linger } from './ui/cover'

/** Says what went wrong instead of leaving a black page. */
class Problem extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError(error: Error) {
    arrived({ failed: true })
    document.documentElement.classList.add('plain') // the room in words
    return { error }
  }
  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return <p className="problem">The room could not be shown. Try reloading the page.<br /><small>{error.message}</small></p>
  }
}

// The line on the page while the room loads.
progress.onChange = () => {
  if (progress.ready) return
  if (progress.preparing) linger()
  else fill(0.03 + 0.62 * Math.min(1, 0.72 * progress.model + 0.28 * progress.light))
}
DefaultLoadingManager.onProgress = (_, loaded, total) => arrived({ light: Math.max(progress.light, total > 20 ? loaded / total : 0) })

// Without 3D the page shows the room in words instead.
if (!document.documentElement.classList.contains('plain')) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Problem>
        <Suspense fallback={null}>
          <App />
        </Suspense>
      </Problem>
    </StrictMode>,
  )
}
