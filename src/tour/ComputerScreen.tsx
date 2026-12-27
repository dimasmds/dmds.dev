import { Component, type CSSProperties, type ReactNode, Suspense } from 'react'

type Props = {
  /** Someone sits in front of it. Otherwise it stays as it was left, out of sight. */
  open: boolean
  /** Width and height of its glass in the room, for what it shows to grow out of. */
  glass?: [number, number]
  screen: { width: number; height: number }
  onLeave: () => void
  children: ReactNode
}

/** What a computer in the room shows, as large as the page. */
export const ComputerScreen = ({ open, glass, screen, onLeave, children }: Props) => (
  <div className={open ? 'desktop' : 'desktop asleep'} inert={!open} style={glass && edges(glass, screen)}>
    <Stuck onLeave={onLeave}>
      <Suspense fallback={null}>{children}</Suspense>
    </Stuck>
  </div>
)

function edges(glass: [number, number], { width, height }: Props['screen']) {
  const size = Math.min(width / glass[0], height / glass[1]) * 0.94
  return { '--off-x': `${(width - glass[0] * size) / 2}px`, '--off-y': `${(height - glass[1] * size) / 2}px` } as CSSProperties
}

/** Shows a way back when it does not start. */
class Stuck extends Component<{ children: ReactNode; onLeave: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  render() {
    if (!this.state.failed) return this.props.children
    return <p className="problem">The desktop did not start. Reload the page to try again.<br /><button onClick={this.props.onLeave}>Back to the desk</button></p>
  }
}
