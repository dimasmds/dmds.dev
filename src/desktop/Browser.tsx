import { type ComponentType, useEffect, useRef, useState } from 'react'
import { ICON } from './icons'
import { findPage, PAGES } from './pages'
import { ArticlePage } from './pages/Article'
import { NotebookPage, NotebooksPage } from './pages/Notebooks'
import type { PageProps } from './pages/parts'
import { GitHubPage, LinkedInPage } from './pages/Profiles'
import { StartPage } from './pages/Start'
import { TalksPage } from './pages/Talks'
import { WorkPage } from './pages/Work'
import type { System } from './system'

export type Visit = { pages: string[]; at: number }

/** All others are notebooks or articles. */
const SHOWS: Record<string, ComponentType<PageProps>> = {
  start: StartPage, work: WorkPage, notebooks: NotebooksPage, talks: TalksPage, github: GitHubPage, linkedin: LinkedInPage,
}
const BOOKMARKS = ['work', 'notebooks', 'talks', 'github', 'linkedin']

export function Browser({ visit, onVisit, system }: { visit: Visit; onVisit: (visit: Visit) => void; system: System }) {
  const page = visit.pages[visit.at]
  const [typed, setTyped] = useState<string | null>(null)
  const [lost, setLost] = useState<string | null>(null)
  const view = useRef<HTMLDivElement>(null)
  useEffect(() => {
    view.current?.scrollTo(0, 0)
    setLost(null)
    setTyped(null)
  }, [page])
  const go = (next: string) => {
    setLost(null)
    system.openPage(next)
  }
  const Shown = SHOWS[page] ?? (page.startsWith('notebooks/') ? NotebookPage : ArticlePage)
  return (
    <div className="browser">
      <div className="address">
        <button aria-label="Previous page" disabled={!visit.at} onClick={() => onVisit({ ...visit, at: visit.at - 1 })}>{ICON.back}</button>
        <button aria-label="Next page" disabled={visit.at === visit.pages.length - 1} onClick={() => onVisit({ ...visit, at: visit.at + 1 })}>{ICON.forward}</button>
        <input id="browser-address" aria-label="Address" autoCapitalize="none" autoComplete="off" spellCheck={false} enterKeyHint="go" value={typed ?? PAGES[page].address} onFocus={(e) => e.target.select()} onChange={(e) => setTyped(e.target.value)} onBlur={() => setTyped(null)} onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== 'Escape') return
          const words = e.key === 'Enter' ? (typed ?? '').trim() : ''
          const next = findPage(words)
          e.currentTarget.blur()
          if (next) go(next)
          else if (words) setLost(words)
        }} />
      </div>
      <nav className="bookmarks" aria-label="Bookmarks">
        <button aria-pressed={page === 'start'} onClick={() => go('start')}>Start</button>
        {BOOKMARKS.map((it) => <button key={it} aria-pressed={it === page} onClick={() => go(it)}>{PAGES[it].title}</button>)}
      </nav>
      <div className="view" ref={view} tabIndex={-1}>
        {lost ? (
          <article className="page">
            <h1>This computer can’t reach that</h1>
            <p>It only knows the pages about Dimas. For “{lost}” you’ll need your own browser.</p>
            <p><button className="go" onClick={() => go('start')}>Go to the start page</button></p>
          </article>
        ) : <Shown key={page} page={page} go={go} />}
      </div>
    </div>
  )
}
