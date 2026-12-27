import { copyFileSync, cpSync, createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { type NotebookEntry, NOTEBOOKS, readNotebooks } from './notebooks.ts'
import { addressOf, feed, listPage, lostPage, notebookPage, type Page, sitemap } from './readingPages.ts'

/** The frame of all pages for reading. Its styles and script are found by Vite, the rest is filled in here. */
export const FRAME = 'src/reading/page.html'
const fill = (frame: string, { lang, head, body }: Page) => frame.replace('lang="id"', `lang="${lang}"`).replace('<!-- head -->', () => head).replace('<!-- body -->', () => body)
const TYPES: Record<string, string> = { mp3: 'audio/mpeg', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

/**
 * Makes a page of every file in content/notebooks, in full, so that anyone can read it without a script.
 * Also the list of them, the page for wrong addresses, the feed and the sitemap.
 */
export const reading = (): Plugin => ({
  name: 'reading',
  // The list, for the browser on the monitor.
  resolveId: (id) => (id === 'virtual:notebooks' ? '\0notebooks' : undefined),
  load(id) {
    if (id !== '\0notebooks') return
    const all = readNotebooks()
    for (const { slug } of all) this.addWatchFile(`${NOTEBOOKS}${slug}.md`)
    return `export default ${JSON.stringify(all.map(({ slug, title, date, about, minutes }): NotebookEntry => ({ slug, title, date, about, minutes })))}`
  },
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const path = decodeURIComponent(new URL(req.url ?? '/', 'http://here').pathname)
      if (!path.startsWith('/notebooks')) return next()
      const [, slug = '', file = ''] = /^\/notebooks\/?([^/]*)\/?(.*)$/.exec(path) ?? []
      const beside = slug === 'pictures' ? `${NOTEBOOKS}pictures/${file}` : file === 'audio.mp3' ? `${NOTEBOOKS}${slug}.mp3` : null
      if (beside) {
        if (beside.includes('..') || !existsSync(beside)) return next()
        res.setHeader('Content-Type', TYPES[beside.split('.').pop()!] ?? 'application/octet-stream')
        res.setHeader('Content-Length', statSync(beside).size)
        return void createReadStream(beside).pipe(res)
      }
      try {
        const all = readNotebooks()
        const one = all.find((it) => it.slug === slug)
        const page = !slug ? listPage(all) : one ? notebookPage(one, all) : lostPage()
        res.statusCode = slug && !one ? 404 : 200
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(await server.transformIndexHtml(`/${FRAME}`, fill(readFileSync(FRAME, 'utf8'), page)))
      } catch (error) {
        next(error)
      }
    })
  },
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const frame = bundle[FRAME]
      if (frame?.type !== 'asset') throw new Error(`${FRAME} was not built`)
      const all = readNotebooks()
      const put = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source })
      const page = (fileName: string, what: Page) => put(fileName, fill(String(frame.source), what))
      for (const it of all) page(`${addressOf(it.slug).slice(1)}index.html`, notebookPage(it, all))
      page('notebooks/index.html', listPage(all))
      page('404.html', lostPage())
      put('rss.xml', feed(all))
      put('sitemap.xml', sitemap(all))
      delete bundle[FRAME]
    },
  },
  writeBundle({ dir }) {
    cpSync(`${NOTEBOOKS}pictures`, join(dir!, 'notebooks/pictures'), { recursive: true })
    for (const { slug, audio } of readNotebooks()) if (audio) copyFileSync(`${NOTEBOOKS}${slug}.mp3`, join(dir!, addressOf(slug), 'audio.mp3'))
  },
})
