import { useState } from 'react'
import { LINKS } from './data/profile'
import { ICON } from './icons'
import { ARTICLES, PAGES } from './pages'
import type { System } from './system'

const FOLDERS: Record<string, { about: string; pages: string[]; links?: [string, string][] }> = {
  Portfolio: { about: 'What I built, and what I look after.', pages: ['work', ...ARTICLES.map(({ slug }) => slug)] },
  'About me': { about: 'Where I come from, and where to find me.', pages: ['linkedin', 'github'], links: [['LinkedIn, the real page', LINKS.linkedin], ['GitHub, the real page', LINKS.github]] },
  Writing: { about: 'Things I said and wrote.', pages: ['notebooks', 'talks'] },
}

export function Files({ system }: { system: System }) {
  const [folder, setFolder] = useState('Portfolio')
  const { about, pages, links = [] } = FOLDERS[folder]
  return (
    <div className="files">
      <nav aria-label="Folders">
        {Object.keys(FOLDERS).map((name) => <button key={name} aria-pressed={name === folder} onClick={() => setFolder(name)}>{ICON.folder}<span>{name}</span></button>)}
      </nav>
      <div>
        <p>{about}</p>
        <ul>
          {pages.map((page) => <li key={page}><button onClick={() => system.openPage(page)}>{ICON.page}<span>{PAGES[page].title}</span></button></li>)}
          {links.map(([name, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{ICON.out}<span>{name}</span></a></li>)}
        </ul>
      </div>
    </div>
  )
}
