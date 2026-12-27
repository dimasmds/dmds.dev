import notebooks from 'virtual:notebooks'
import type { Article } from '../../vite/portfolio'
import { FIXED } from './fixed'

/** Every file in content/portfolio is an article. Those that start with _ are drafts. */
const found = import.meta.glob<Article>(['/content/portfolio/*.md', '!/content/portfolio/_*.md'], { eager: true, import: 'default' })
export const ARTICLES = Object.values(found).sort((a, b) => a.order - b.order)

const { start, work, ...others } = FIXED
/** Pages of the browser. The keys are also in the address: #monitor-direviu, #monitor-notebooks/<slug>. */
export const PAGES: Record<string, { title: string; address: string }> = {
  start,
  work,
  ...Object.fromEntries(ARTICLES.map(({ slug, title }) => [slug, { title, address: `dimas/work/${slug}` }])),
  ...others,
}
/** Those worth a place in a list. The notebooks have their own. */
export const MAIN = Object.keys(PAGES).filter((page) => page !== 'start')
for (const { slug, title } of notebooks) PAGES[`notebooks/${slug}`] = { title, address: `dmds.dev/notebooks/${slug}` }
export const isPage = (name: string) => Object.hasOwn(PAGES, name)

/** Which page someone means by what they typed. */
export function findPage(words: string) {
  const text = words.toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
  if (isPage(text)) return text
  const all = Object.entries(PAGES)
  return (all.find(([, it]) => it.address === text) ?? all.find(([page, it]) => text.length > 1 && (`${it.title} ${it.address}`.toLowerCase().includes(text) || text.includes(page))))?.[0] ?? null
}
