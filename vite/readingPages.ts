import { type Notebook, SUBJECTS } from './notebooks.ts'

export const SITE = 'https://dmds.dev'
export const AUTHOR = 'Dimas Maulana Dwi Saputra'
/** How a page looks to others: search engines, and apps that show a preview of a link. */
export type Page = { lang: string; head: string; body: string }

const safe = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const onDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const whole = (address: string) => new URL(address, SITE).href
export const addressOf = (slug: string) => `/notebooks/${slug}/`
export const facts = (data: object) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll('<', '\\u003c')}</script>`
export const person = { '@type': 'Person', name: AUTHOR, url: `${SITE}/`, jobTitle: 'Engineering Manager', worksFor: { '@type': 'Organization', name: 'Dicoding' }, sameAs: ['https://github.com/dimasmds', 'https://www.linkedin.com/in/dimasmds/'] }

const meta = ({ title, name, summary, address, picture, type }: { title: string; name: string; summary: string; address: string; picture: string; type: string }) => `<title>${safe(title)}</title>
    <meta name="description" content="${safe(summary)}" />
    <link rel="canonical" href="${whole(address)}" />
    <meta property="og:site_name" content="${AUTHOR}" />
    <meta property="og:locale" content="id_ID" />
    <meta property="og:type" content="${type}" />
    <meta property="og:title" content="${safe(name)}" />
    <meta property="og:description" content="${safe(summary)}" />
    <meta property="og:url" content="${whole(address)}" />
    <meta property="og:image" content="${safe(whole(picture))}" />
    <meta name="twitter:card" content="summary_large_image" />`

const top = (left: string, to: string) => `<header class="top">${left}<a class="room" href="${to}">Masuk ke ruang kerja saya</a></header>`
const foot = `<footer class="foot"><a href="/#monitor-linkedin">Tentang saya</a><a href="https://github.com/dimasmds">GitHub</a><a href="https://www.linkedin.com/in/dimasmds/">LinkedIn</a><a href="/rss.xml">RSS</a></footer>`
const row = ({ slug, title, date, about, minutes }: Notebook) => `<li data-about="${about}"><a href="${addressOf(slug)}">${safe(title)}</a><small>${SUBJECTS[about]}, <time datetime="${date}">${onDay(date)}</time>, ${minutes} menit</small></li>`

/** Others with the same tags, or at least about the same. */
function relatedTo(one: Notebook, all: Notebook[]) {
  const score = (it: Notebook) => 2 * it.tags.filter((tag) => one.tags.includes(tag)).length + (it.about === one.about ? 1 : 0)
  return all.filter((it) => it !== one && score(it) > 0).sort((a, b) => score(b) - score(a) || b.date.localeCompare(a.date)).slice(0, 3)
}

export function notebookPage(it: Notebook, all: Notebook[]): Page {
  const { slug, title, date, summary, tags, headings, html, audio, minutes, about } = it
  const picture = it.picture ?? '/preview.jpg'
  const address = addressOf(slug)
  const parts = headings.filter(({ depth }) => depth === 2)
  const related = relatedTo(it, all)
  return {
    lang: 'id',
    head: `${it.picture?.startsWith('https:') ? `<link rel="preconnect" href="${new URL(it.picture).origin}" />\n    ` : ''}${meta({ title: `${title} | ${AUTHOR}`, name: title, summary, address, picture, type: 'article' })}
    <meta property="article:published_time" content="${date}" />
    ${tags.map((tag) => `<meta property="article:tag" content="${safe(tag)}" />`).join('')}
    ${facts({ '@type': 'BlogPosting', headline: title, description: summary, datePublished: date, inLanguage: 'id', image: whole(picture), url: whole(address), mainEntityOfPage: whole(address), keywords: tags.join(', '), articleSection: SUBJECTS[about], author: person, publisher: person, ...(audio && { audio: { '@type': 'AudioObject', contentUrl: whole(`${address}audio.mp3`), encodingFormat: 'audio/mpeg' } }) })}
    ${facts({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Catatan', item: whole('/notebooks/') }, { '@type': 'ListItem', position: 2, name: title, item: whole(address) }] })}`,
    body: `${top('<a href="/notebooks/">Semua catatan</a>', `/#monitor-notebooks/${slug}`)}
    <main>
      <article>
        <h1>${safe(title)}</h1>
        <p class="when"><time datetime="${date}">${onDay(date)}</time>, ${minutes} menit baca</p>
        ${audio ? `<figure class="listen"><figcaption>Versi audio</figcaption><audio controls preload="none" src="${address}audio.mp3"></audio></figure>` : ''}
        ${parts.length > 2 ? `<details class="parts"><summary>Isi catatan</summary><ol>${parts.map(({ id, text }) => `<li><a href="#${id}">${safe(text)}</a></li>`).join('')}</ol></details>` : ''}
        <div class="text">${html}</div>
      </article>
      ${related.length ? `<aside><h2>Baca juga</h2><ul class="list">${related.map(row).join('')}</ul></aside>` : ''}
    </main>
    ${foot}`,
  }
}

export function listPage(all: Notebook[]): Page {
  const summary = 'Catatan tentang memimpin tim engineering, membesarkan anak, iman, dan teknologi, sering kali beserta riset di baliknya.'
  const years = [...new Set(all.map(({ date }) => date.slice(0, 4)))]
  const about = Object.entries(SUBJECTS).filter(([key]) => all.some((it) => it.about === key))
  return {
    lang: 'id',
    head: `${meta({ title: `Catatan | ${AUTHOR}`, name: `Catatan ${AUTHOR}`, summary, address: '/notebooks/', picture: '/preview.jpg', type: 'website' })}
    ${facts({ '@type': 'Blog', name: `Catatan ${AUTHOR}`, description: summary, url: whole('/notebooks/'), inLanguage: 'id', author: person })}`,
    body: `${top('', '/')}
    <main class="all">
      <h1>Catatan</h1>
      <p class="lead">${summary}</p>
      <fieldset class="subjects"><legend>Topik</legend>${[['', 'Semua'], ...about].map(([key, name]) => `<label><input type="radio" name="about" value="${key}"${key ? '' : ' checked'} />${name}</label>`).join('')}</fieldset>
      ${years.map((year) => `<section><h2>${year}</h2><ul class="list">${all.filter(({ date }) => date.startsWith(year)).map(row).join('')}</ul></section>`).join('\n      ')}
    </main>
    ${foot}`,
  }
}

export const lostPage = (): Page => ({
  lang: 'en',
  head: '<title>Nothing here</title><meta name="robots" content="noindex" />',
  body: `<main class="lost">
      <h1>There is nothing here</h1>
      <p class="lead">The page has moved, or it never was. The room is still open, and so are my notes.</p>
      <p><a class="room" href="/">Go to the room</a> <a href="/notebooks/">Read the notes, in Indonesian</a></p>
    </main>`,
})

export const feed = (all: Notebook[]) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${AUTHOR}</title>
    <link>${SITE}/notebooks/</link>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
    <description>Secuil catatan yang perlu disimpan dan dibagikan</description>
    <language>id</language>
    <lastBuildDate>${new Date(all[0].date).toUTCString()}</lastBuildDate>
${all.map(({ slug, title, date, summary, tags }) => `    <item>
      <title>${safe(title)}</title>
      <link>${whole(addressOf(slug))}</link>
      <guid>${SITE}/notebooks/${slug}</guid>
      <pubDate>${new Date(date).toUTCString()}</pubDate>
      <description>${safe(summary)}</description>
${tags.map((tag) => `      <category>${safe(tag)}</category>\n`).join('')}    </item>`).join('\n')}
  </channel>
</rss>
`

export const sitemap = (all: Notebook[]) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}/</loc></url>
  <url><loc>${SITE}/notebooks/</loc><lastmod>${all[0].date}</lastmod></url>
${all.map(({ slug, date }) => `  <url><loc>${whole(addressOf(slug))}</loc><lastmod>${date}</lastmod></url>`).join('\n')}
</urlset>
`
