import type { MouseEvent } from 'react'
import { BLOCKS } from '../blocks'
import { ARTICLES } from '../pages'
import { Next, type PageProps } from './parts'

/** One file from content/portfolio. */
export function ArticlePage({ page, go }: PageProps) {
  const at = ARTICLES.findIndex(({ slug }) => slug === page)
  const { blocks, next } = ARTICLES[at]
  const after = ARTICLES[(at + 1) % ARTICLES.length]
  const [to, why] = next ?? [after.slug, after.tagline ?? after.summary]
  /** Links to other articles open in this browser. */
  const follow = (e: MouseEvent) => {
    const link = (e.target as Element).closest<HTMLElement>('[data-page]')
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    go(link.dataset.page!)
  }
  return (
    <article className="page" onClick={follow}>
      {blocks.map((block, i) => {
        if ('html' in block) return <div key={i} className="prose" dangerouslySetInnerHTML={{ __html: block.html }} />
        const Block = BLOCKS[block.name]
        return Block ? <Block key={i} text={block.text} /> : <pre key={i} className="code"><code>{block.text}</code></pre>
      })}
      {to !== page && <Next page={to} go={go}>{why}</Next>}
    </article>
  )
}
