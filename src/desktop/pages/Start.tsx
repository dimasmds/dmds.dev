import notebooks from 'virtual:notebooks'
import { talks } from '../data/profile'
import { PAGES } from '../pages'
import type { PageProps } from './parts'

export function StartPage({ go }: PageProps) {
  const tiles = {
    work: 'What I build and look after',
    notebooks: `${notebooks.length} pieces, in Indonesian`,
    github: 'Code, in public',
    linkedin: 'How I got here',
    talks: `${talks.length} recordings`,
  }
  return (
    <article className="page start" aria-label="Start">
      <ul className="tiles">
        {Object.entries(tiles).map(([page, about]) => <li key={page}><button onClick={() => go(page)}><strong>{PAGES[page].title}</strong><span>{about}</span></button></li>)}
      </ul>
      <h2>Lately on my mind</h2>
      <ul className="plain-list">
        {notebooks.slice(0, 3).map(({ slug, title, about }) => <li key={slug}><button className="link" onClick={() => go(`notebooks/${slug}`)}>{title}</button><small>{about}</small></li>)}
      </ul>
    </article>
  )
}
