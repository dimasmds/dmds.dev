import { existsSync, readFileSync } from 'node:fs'
import hljs from 'highlight.js/lib/common'
import { marked, type Token, type Tokens } from 'marked'
import { filesIn, frontMatter } from './frontMatter.ts'

export const NOTEBOOKS = new URL('../content/notebooks/', import.meta.url).pathname
/** What they are about, in the language of the room and in their own. */
export const SUBJECTS: Record<string, string> = { Leadership: 'Kepemimpinan', Family: 'Keluarga', Faith: 'Iman', Technology: 'Teknologi', Stories: 'Cerita' }

/** What a list of them needs to know. */
export type NotebookEntry = { slug: string; title: string; date: string; about: string; minutes: number }
export type Notebook = NotebookEntry & {
  tags: string[]
  /** For search engines and previews of the link. */
  summary: string
  picture?: string
  audio: boolean
  headings: { id: string; text: string; depth: number }[]
  html: string
}

const plain = (html: string) => html.replaceAll(/<[^>]+>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&').replaceAll(/\s+/g, ' ').trim()
const safe = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const shorten = (text: string, most: number) => (text.length <= most ? text : `${text.slice(0, most).replace(/[\s,.;:—-]+\S*$/, '')}…`)

/** A paragraph that is only a picture, or the credit below one. */
const isAside = ({ tokens = [] }: Tokens.Paragraph) => tokens.every(({ type, raw }) => type === 'image' || type === 'em' || !raw.trim())

function read(slug: string): Notebook {
  const wrong = (what: string) => new Error(`content/notebooks/${slug}.md: ${what}`)
  if (!/^[a-z0-9-]+$/.test(slug)) throw wrong('the name of the file is also its address: small letters, numbers and dashes')
  const { about, body } = frontMatter(readFileSync(`${NOTEBOOKS}${slug}.md`, 'utf8'), ['title', 'date', 'about', 'tags', 'summary'], ['title', 'date', 'about'], wrong)
  if (!/^\d{4}-\d\d-\d\d$/.test(about.date) || Number.isNaN(Date.parse(about.date))) throw wrong('the date looks like 2026-12-31')
  if (!SUBJECTS[about.about]) throw wrong(`about is one of ${Object.keys(SUBJECTS).join(', ')}`)

  const pictures: string[] = []
  const headings: Notebook['headings'] = []
  const renderer = new marked.Renderer()
  renderer.heading = function ({ tokens, depth }) {
    const inside = this.parser.parseInline(tokens)
    const text = plain(inside)
    const name = text.toLowerCase().replaceAll(/[^\w\s-]/g, '').trim().replaceAll(/[\s-]+/g, '-') || 'bagian'
    let id = name
    for (let i = 1; headings.some((it) => it.id === id); i++) id = `${name}-${i}`
    const level = Math.max(2, depth) // the title is the only first one
    headings.push({ id, text, depth: level })
    return `<h${level} id="${id}">${inside}</h${level}>\n`
  }
  renderer.link = function ({ href, tokens }) {
    const outside = /^https?:/.test(href) && !href.startsWith('https://dmds.dev/')
    return `<a href="${safe(href.replace(/^https:\/\/dmds\.dev/, ''))}"${outside ? ' target="_blank" rel="noreferrer"' : ''}>${this.parser.parseInline(tokens)}</a>`
  }
  renderer.image = ({ href, text }) => {
    const here = !/^(https?:|\/)/.test(href)
    if (here && !existsSync(`${NOTEBOOKS}${href}`)) throw wrong(`there is no picture ${href}`)
    const src = here ? `/notebooks/${href}` : href
    pictures.push(src)
    return `<img src="${safe(src)}" alt="${safe(text)}" ${pictures.length > 1 ? 'loading="lazy"' : 'fetchpriority="high"'} />`
  }
  renderer.table = function (table) {
    return `<div class="wide">${marked.Renderer.prototype.table.call(this, table)}</div>`
  }
  renderer.code = ({ text, lang = '' }) => {
    if (lang === 'mermaid') return `<pre class="diagram">${safe(text)}</pre>\n` // src/reading/diagrams.ts draws it
    return `<pre><code>${hljs.getLanguage(lang) ? hljs.highlight(text, { language: lang }).value : safe(text)}</code></pre>\n`
  }

  const tokens = marked.lexer(body)
  const first = tokens.find(({ type }) => type !== 'space')
  if (first?.type === 'heading' && first.depth === 1) tokens.splice(tokens.indexOf(first), 1) // its title again
  const html = marked.parser(tokens, { renderer })
  const start = tokens.filter((token: Token): token is Tokens.Paragraph => token.type === 'paragraph' && !isAside(token as Tokens.Paragraph)).slice(0, 3)
  const words = plain(html.replaceAll(/<pre.*?<\/pre>/gs, '')).split(' ').length
  return {
    slug, title: about.title, date: about.date, about: about.about, html, headings,
    tags: about.tags?.split(',').map((tag) => tag.trim()).filter(Boolean) ?? [],
    summary: about.summary ?? shorten(plain(marked.parser(start)) || about.title, 158),
    minutes: Math.max(1, Math.ceil(words / 200)),
    picture: pictures[0],
    audio: existsSync(`${NOTEBOOKS}${slug}.mp3`),
  }
}

/** All of them, the newest first. */
export const readNotebooks = () => filesIn(NOTEBOOKS).map(read).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
