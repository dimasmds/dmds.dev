import { type MouseEvent, useEffect, useRef, useState } from 'react'
import notebooks from 'virtual:notebooks'
import { drawDiagrams } from '../../reading/drawDiagrams'
import '../../reading/text.css'
import { ICON } from '../icons'
import { isPage, PAGES } from '../pages'
import { type PageProps, RealPage } from './parts'

const dayOf = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function NotebooksPage({ go }: PageProps) {
  const [about, setAbout] = useState('All')
  const shown = notebooks.filter((it) => about === 'All' || it.about === about)
  return (
    <article className="page">
      <h1>Notebooks</h1>
      <p className="lead">I write about leading engineers, raising children, faith, and technology, often with the research behind it. In Indonesian.</p>
      <RealPage of="notebooks" name="notebooks" />
      <div className="choices" role="group" aria-label="Subject">
        {['All', ...new Set(notebooks.map((it) => it.about))].map((it) => <button key={it} aria-pressed={it === about} onClick={() => setAbout(it)}>{it}</button>)}
      </div>
      <ul className="plain-list">
        {shown.map(({ slug, title, date }) => <li key={slug}><button className="link" onClick={() => go(`notebooks/${slug}`)}>{title}</button><small>{dayOf(date)}</small></li>)}
      </ul>
    </article>
  )
}

/** One of them. Its text comes from its own page, /notebooks/<slug>/. */
export function NotebookPage({ page, go }: PageProps) {
  const [text, setText] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const place = useRef<HTMLDivElement>(null)
  const { date, minutes } = notebooks.find(({ slug }) => page === `notebooks/${slug}`)!
  useEffect(() => {
    const leave = new AbortController()
    fetch(`/${page}/`, { signal: leave.signal })
      .then((answer) => (answer.ok ? answer.text() : Promise.reject(answer.status)))
      .then((html) => setText(new DOMParser().parseFromString(html, 'text/html').querySelector('.text')!.innerHTML))
      .catch(() => !leave.signal.aborted && setFailed(true))
    return () => leave.abort()
  }, [page])
  useEffect(() => (text ? drawDiagrams(place.current!) : undefined), [text])
  /** Links to other notebooks open in this browser. */
  const follow = (e: MouseEvent) => {
    const to = (e.target as Element).closest('a')?.getAttribute('href')?.replace(/^\/|\/$/g, '')
    if (!to || !isPage(to) || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    go(to)
  }
  return (
    <article className="page" lang="id">
      <h1>{PAGES[page].title}</h1>
      <p className="source"><time dateTime={date}>{dayOf(date)}</time>, {minutes} min</p>
      <a className="real" lang="en" href={`/${page}/`} target="_blank" rel="noreferrer">Open on its own page{ICON.out}</a>
      {failed ? <p lang="en">This one did not load. Try its own page.</p> : <Text ref={place} html={text ?? ''} onClick={follow} />}
    </article>
  )
}

/** Written once, so that the drawn diagrams stay. */
const Text = ({ html, ref, onClick }: { html: string; ref: React.Ref<HTMLDivElement>; onClick: (e: MouseEvent) => void }) => <div className="text" ref={ref} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
