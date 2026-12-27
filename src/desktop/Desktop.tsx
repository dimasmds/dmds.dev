import '@fontsource-variable/jetbrains-mono/wght.css'
import '@fontsource-variable/schibsted-grotesk/wght.css'
import { roomTime } from '../roomTime'
import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { Browser, type Visit } from './Browser'
import { Files } from './Files'
import { ICON } from './icons'
import { Launcher } from './Launcher'
import { isPage, PAGES } from './pages'
import { Settings } from './Settings'
import { APPS, type AppName, type Look, type RoomAction, type System } from './system'
import { Terminal } from './Terminal'
import { Wallpaper } from './Wallpaper'
import './desktop.css'

type Props = {
  open: boolean
  /** It is morning in the room. */
  day: boolean
  onLeave: () => void
  onRoom: (action: RoomAction) => void
}

const NARROW = matchMedia('(max-width: 760px)')
const pageInUrl = () => {
  const name = location.hash.replace(/^#\w+-?/, '')
  return isPage(name) ? name : 'start'
}

function Clock() {
  // The same as on the wall.
  const [time, setTime] = useState(() => roomTime.text)
  useEffect(() => {
    const look = () => setTime(roomTime.text)
    const timer = setInterval(look, 5000)
    const stop = roomTime.watch(look)
    return () => {
      clearInterval(timer)
      stop()
    }
  }, [])
  return <span className="clock">Bandung <time>{time}</time></span>
}

/** The desktop on the monitor. Stays as it was left when the visitor gets up and comes back. */
export default function Desktop({ open, day, onLeave, onRoom }: Props) {
  const [windows, setWindows] = useState<AppName[]>(() => (NARROW.matches || pageInUrl() !== 'start' ? ['browser'] : ['browser', 'terminal']))
  const [front, setFront] = useState<AppName | undefined>('browser')
  const [large, setLarge] = useState(false)
  const [look, setLook] = useState<Look>('auto')
  const [launching, setLaunching] = useState(false)
  const [visit, setVisit] = useState<Visit>(() => ({ pages: [pageInUrl()], at: 0 }))
  const [note, setNote] = useState<'later' | 'shown' | 'done'>('later')
  const desk = useRef<HTMLDivElement>(null)
  const page = visit.pages[visit.at]

  const openApp = useCallback((app: AppName) => {
    setWindows((all) => (all.includes(app) ? all : [...all, app]))
    setFront(app)
    setLarge(false)
    setLaunching(false)
  }, [])
  const openPage = useCallback((next: string) => {
    setVisit(({ pages, at }) => (pages[at] === next ? { pages, at } : { pages: [...pages.slice(0, at + 1), next], at: at + 1 }))
    openApp('browser')
    if (next !== 'start') setNote('done')
  }, [openApp])
  const close = (app: AppName) => {
    const rest = windows.filter((w) => w !== app)
    setWindows(rest)
    setLarge(false)
    if (front === app) setFront(rest.at(-1))
  }
  const system: System = { openPage, openApp, room: onRoom, leave: onLeave }

  // The address says which page is open, so that it can be shared.
  useEffect(() => {
    if (!open) return
    try {
      history.replaceState(null, '', page === 'start' ? '#monitor' : `#monitor-${page}`)
    } catch {
      // Not allowed where the site is shown inside another one.
    }
  }, [open, page])

  // One quiet hint, for those who are still looking around.
  useEffect(() => {
    if (!open || note !== 'later') return
    const timer = setTimeout(() => setNote('shown'), 6000)
    return () => clearTimeout(timer)
  }, [open, note])

  useEffect(() => {
    if (!open) return
    desk.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === ' ')) {
        e.preventDefault()
        setLaunching((now) => !now)
      } else if (e.key === 'Escape') {
        if (launching) setLaunching(false)
        else if (!(e.target instanceof HTMLElement && e.target.matches('input, textarea'))) onLeave()
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [open, launching, onLeave])

  const inside: Record<AppName, ReactNode> = {
    browser: <Browser visit={visit} onVisit={setVisit} system={system} />,
    terminal: <Terminal system={system} active={open && front === 'terminal'} />,
    files: <Files system={system} />,
    settings: <Settings look={look} onLook={setLook} system={system} />,
  }
  const light = look === 'light' || (look === 'auto' && day)

  return (
    <div className="os" data-look={light ? 'light' : 'dark'} ref={desk} tabIndex={-1} role="application" aria-label="Dimas’s computer">
      <Wallpaper light={light} />
      <header className="bar">
        <div className="side">
          <button className="apps" aria-expanded={launching} onClick={() => setLaunching(!launching)}>{ICON.apps}<span>Apps</span></button>
          {windows.map((app) => (
            <button key={app} className="task" aria-label={APPS[app].title} aria-pressed={app === front} onClick={() => openApp(app)}>{ICON[app]}<span>{APPS[app].title}</span></button>
          ))}
        </div>
        <Clock />
        <div className="side end">
          <button className="leave" onClick={onLeave}><span>Back to the desk</span>{ICON.leave}</button>
        </div>
      </header>

      <main className="space" data-windows={Math.min(4, windows.length)} data-large={large || undefined}>
        {windows.length === 0 && (
          <div className="icons">
            <button onClick={() => openApp('files')}>{ICON.folder}<span>Portfolio</span></button>
            <button onClick={() => openApp('browser')}>{ICON.browser}<span>Browser</span></button>
            <button onClick={() => openApp('terminal')}>{ICON.terminal}<span>Terminal</span></button>
          </div>
        )}
        {windows.map((app, i) => (
          <section key={app} className="window" data-front={app === front || undefined} style={{ '--n': i } as CSSProperties} aria-label={app === 'browser' ? `Browser: ${PAGES[page].title}` : APPS[app].title} onPointerDownCapture={() => setFront(app)}>
            <div className="head">
              {ICON[app]}
              <span>{app === 'browser' ? PAGES[page].title : APPS[app].title}</span>
              {windows.length > 1 && <button className="size" aria-label={large ? 'Show all windows' : 'Make larger'} onClick={() => { setFront(app); setLarge(!large) }}>{large ? ICON.smaller : ICON.larger}</button>}
              <button aria-label={`Close ${APPS[app].title}`} onClick={() => close(app)}>{ICON.close}</button>
            </div>
            <div className="body">{inside[app]}</div>
          </section>
        ))}
      </main>

      {note === 'shown' && !launching && (
        <aside className="note" role="status">
          <p><strong>New here?</strong> Start with my work: three things I’m proud of.</p>
          <div>
            <button className="go" onClick={() => openPage('work')}>Show me</button>
            <button onClick={() => setNote('done')}>Not now</button>
          </div>
        </aside>
      )}
      {launching && <Launcher system={system} onClose={() => setLaunching(false)} />}
    </div>
  )
}
