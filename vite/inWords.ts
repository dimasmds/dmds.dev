import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { readNotebooks } from './notebooks.ts'
import { readPortfolio } from './portfolio.ts'
import { addressOf, AUTHOR, facts, person, SITE } from './readingPages.ts'

type Thing = { title: string; note?: string }
const read = (file: string) => JSON.parse(readFileSync(new URL(`../public/room/${file}`, import.meta.url), 'utf8'))
const safe = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const list = (things: Thing[]) => `<ul>${things.map(({ title, note }) => `<li>${safe(title)}${note ? `, ${safe(note)}` : ''}</li>`).join('')}</ul>`

/** What is in the room, as text in the page itself: for search engines, and where 3D is not possible. */
export const inWords = (): Plugin => ({
  name: 'room-in-words',
  transformIndexHtml(html) {
    const { items } = read('light/scene.json') as { items: Record<string, (Thing & { front?: unknown })[]> }
    const music = (read('music/book.json') as (Thing & { steps?: unknown })[]).filter((page) => page.steps)
    const parts: [string, string][] = [
      ['My work', list(readPortfolio().map(({ title, summary }) => ({ title: `${title}: ${summary}` })))],
      ['Notebooks, in Indonesian', `<ul>${readNotebooks().slice(0, 12).map(({ slug, title }) => `<li><a href="${addressOf(slug)}">${safe(title)}</a></li>`).join('')}<li><a href="/notebooks/">All notebooks</a></li></ul>`],
      ['Elsewhere', `<ul>${[['https://github.com/dimasmds', 'GitHub'], ['https://www.linkedin.com/in/dimasmds/', 'LinkedIn']].map(([to, name]) => `<li><a href="${to}">${name}</a></li>`).join('')}</ul>`],
      ['On the desk, being read', list(items.d_reading)],
      ['On the desk, to drink', list(items.d_cup)],
      ['On the bookshelf', list(items.d_books)],
      ['Pins beside the desk: what I work with, where I worked, and my certificates', list(items.d_pins.map(({ title, note }) => ({ title: `${title}: ${note}` })))],
      ['PS4 games', list(items.d_games.filter((it) => it.front))],
      ['Music on the piano', list([...new Set(music.map(({ title }) => title))].map((title) => ({ title })))],
      ['Thanks', list([{ title: 'Salamander Grand Piano', note: 'the piano recordings, by Alexander Holm (CC BY 3.0)' }])],
    ]
    return html
      .replace('<!-- things -->', () => parts.map(([title, body]) => `<h2>${title}</h2>${body}`).join(''))
      .replace('<!-- facts -->', () => facts({ '@type': 'WebSite', name: AUTHOR, alternateName: 'dmds.dev', url: `${SITE}/`, author: person, publisher: person }))
  },
})
