import { readFileSync } from 'node:fs'
import { marked, type Token } from 'marked'
import type { Plugin } from 'vite'
import { FIXED } from '../src/desktop/fixed.ts'
import { filesIn, frontMatter } from './frontMatter.ts'

/** Markdown as HTML, or a fenced block: its name and what is in it. src/desktop/blocks draws those. */
export type Block = { html: string } | { name: string; text: string }
export type Article = {
  slug: string
  title: string
  summary: string
  /** Its place among the others. */
  order: number
  /** Its part in the story on the page "My work". Without one it is listed below that. */
  role?: string
  tagline?: string
  /** A number, and what it counts. */
  figure?: [string, string]
  /** The page to go on to, and why. */
  next?: [string, string]
  blocks: Block[]
}

const FOLDER = new URL('../content/portfolio/', import.meta.url).pathname
const KEYS = ['title', 'summary', 'order', 'role', 'tagline', 'figure', 'next']
const slugs = () => filesIn(FOLDER)

/** Reads one article. Pictures beside it become %0%, %1%…, in the order of `pictures`. */
function parse(slug: string, source: string) {
  const wrong = (what: string) => new Error(`content/portfolio/${slug}.md: ${what}`)
  const known = [...Object.keys(FIXED), ...slugs()]
  const page = (name: string) => {
    if (!known.includes(name)) throw wrong(`there is no page "${name}", only ${known.join(', ')}`)
    return name
  }
  if (!/^[a-z0-9-]+$/.test(slug) || slug in FIXED) throw wrong('the name of the file is also its address: small letters, numbers and dashes, and not one that is taken')

  const { about, body } = frontMatter(source, KEYS, ['title', 'summary'], wrong)
  const pair = (key: string) => {
    if (!about[key]) return
    const parts = about[key].split('|').map((part) => part.trim())
    if (parts.length !== 2) throw wrong(`${key} has two parts, with a | between them`)
    return parts as [string, string]
  }

  const pictures: string[] = []
  let first = true
  const renderer = new marked.Renderer()
  renderer.paragraph = function ({ tokens }) {
    const start = first ? ' class="lead"' : ''
    first = false
    return `<p${start}>${this.parser.parseInline(tokens)}</p>\n`
  }
  renderer.blockquote = function ({ tokens }) {
    return this.parser.parse(tokens).replaceAll('<p>', '<p class="source">')
  }
  renderer.link = function ({ href, tokens }) {
    const text = this.parser.parseInline(tokens)
    return /^(https?:|mailto:|\/)/.test(href) ? `<a href="${href}" target="_blank" rel="noreferrer">${text}</a>` : `<a href="#monitor-${page(href)}" data-page="${href}">${text}</a>`
  }
  renderer.image = ({ href, text }) => `<img src="${/^(https?:|\/)/.test(href) ? href : `%${pictures.push(href) - 1}%`}" alt="${text.replaceAll('"', '&quot;')}" loading="lazy" />`

  const blocks: Block[] = []
  let plain: Token[] = []
  const flush = () => {
    if (plain.some(({ type }) => type !== 'space')) blocks.push({ html: marked.parser(plain, { renderer }) })
    plain = []
  }
  for (const token of marked.lexer(/^# /m.test(body) ? body : `# ${about.title}\n\n${body}`)) {
    if (token.type !== 'code') {
      plain.push(token)
      continue
    }
    flush()
    blocks.push({ name: token.lang ?? '', text: token.text })
  }
  flush()

  const next = pair('next')
  if (next) page(next[0])
  const { title, summary, role, tagline } = about
  const article: Article = { slug, title, summary, order: Number(about.order ?? 1000), role, tagline, figure: pair('figure'), next, blocks }
  return { article, pictures }
}

/** All of them, for the page in words. */
export const readPortfolio = () => slugs().map((slug) => parse(slug, readFileSync(`${FOLDER}${slug}.md`, 'utf8')).article).sort((a, b) => a.order - b.order)

/** Lets the site import content/portfolio/*.md as articles. */
export const portfolio = (): Plugin => ({
  name: 'portfolio',
  transform(source, id) {
    const file = id.split('?')[0]
    if (!file.startsWith(FOLDER) || !file.endsWith('.md')) return
    const { article, pictures } = parse(file.slice(FOLDER.length, -3), source)
    const imports = pictures.map((path, i) => `import picture${i} from ${JSON.stringify(path.startsWith('.') ? path : `./${path}`)}\n`).join('')
    return { code: `${imports}export default ${JSON.stringify(article).replaceAll(/%(\d+)%(?=\\")/g, '" + picture$1 + "')}`, map: null }
  },
})
