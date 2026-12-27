import type { Article } from '../../../vite/portfolio'
import { ARTICLES } from '../pages'
import type { PageProps } from './parts'

const List = ({ of, go }: { of: Article[]; go: PageProps['go'] }) => (
  <ol className="loop">
    {of.map(({ slug, title, summary, role, tagline, figure }) => (
      <li key={slug}><button onClick={() => go(slug)}><strong>{role ?? title}</strong><span>{tagline ?? summary}</span>{figure && <><b>{figure[0]}</b><small>{figure[1]}</small></>}</button></li>
    ))}
  </ol>
)

/** The articles with a `role` tell one story together. Others follow below it. */
export function WorkPage({ go }: PageProps) {
  const more = ARTICLES.filter(({ role }) => !role)
  return (
    <article className="page">
      <h1>Three jobs, one student</h1>
      <p className="lead">Someone signs up to learn to code. They read a course, send in a project, and get an answer. I work on every part of that.</p>
      <List of={ARTICLES.filter(({ role }) => role)} go={go} />
      <p>It is also personal. I was a Dicoding student first, and what changed things for me was having my code read by someone in the industry. That’s the part I wanted every student to get quickly.</p>
      {more.length > 0 && <><h2>Also</h2><List of={more} go={go} /></>}
      <p className="source">Numbers are rounded, as of December 2026. An enrolment is one person in one course.</p>
    </article>
  )
}
