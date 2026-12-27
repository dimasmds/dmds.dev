import { type ReactNode, useEffect, useRef, useState } from 'react'
import { rowsOf } from './blocks/lists'
import { LINKS } from './data/profile'
import { ARTICLES, isPage, MAIN, PAGES } from './pages'
import type { System } from './system'

const FILES: Record<string, string> = {
  'about.md': 'Works at Dicoding in Bandung, and was a student there first.\nFather, novice pianist, and always in the middle of a book.',
  'credits.md': 'Piano recordings: Salamander Grand Piano\nby Alexander Holm, CC BY 3.0.\nhttps://creativecommons.org/licenses/by/3.0/',
  ...Object.fromEntries(ARTICLES.map(({ slug, summary }) => [`portfolio/${slug}.md`, `${summary}\nThe whole story: open ${slug}`])),
}
/** What happened, from all articles, newest first. */
const HISTORY = ARTICLES.flatMap(({ blocks }) => blocks.flatMap((block) => ('name' in block && block.name === 'history' ? rowsOf(block.text) : []))).sort(([a], [b]) => b.localeCompare(a))
const HELP: [string, string][] = [
  ['about', 'a bit about me'],
  ['ls, cat', 'look around'],
  ['open', `a page: ${MAIN.join(', ')}`],
  ['git log', 'some history'],
  ['contact', 'where to find me'],
  ['piano, radio, rain, lamp, ps4', 'things in this room'],
  ['clear, exit', 'the usual'],
]
const COMMANDS = ['help', 'about', 'ls', 'cat', 'open', 'git log', 'contact', 'piano', 'radio', 'rain', 'lamp', 'ps4', 'clear', 'exit', 'fetch', 'whoami', 'sudo']

const Mountain = () => <pre aria-hidden="true">{'      ______\n  ___/      \\___\n /              \\\n/________________\\'}</pre>

const Fetch = () => (
  <div className="fetch">
    <Mountain />
    <dl>
      <dt>dimas</dt><dd>@ thinkpad</dd>
      <dt>Job</dt><dd>Engineering Manager, Dicoding</dd>
      <dt>Home</dt><dd>Bandung, Indonesia</dd>
      <dt>Writes</dt><dd>TypeScript, PHP, some Rust</dd>
      <dt>Reads</dt><dd>Laskar Pelangi, again</dd>
      <dt>Plays</dt><dd>piano, a novice</dd>
    </dl>
  </div>
)

export function Terminal({ system, active }: { system: System; active: boolean }) {
  const [lines, setLines] = useState<ReactNode[]>([<div className="fetch"><Mountain /></div>, 'Type help, or just look around.'])
  const [words, setWords] = useState('')
  const [past, setPast] = useState<string[]>([])
  const [recall, setRecall] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Not on touch screens, where it would bring up the keyboard.
    if (active && matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true })
  }, [active])
  useEffect(() => {
    const box = end.current?.parentElement
    if (box && lines.length > 2) box.scrollTop = box.scrollHeight
  }, [lines])

  const answer = (line: string): ReactNode => {
    const [command, ...rest] = line.split(/\s+/)
    const about = rest.join(' ')
    switch (command) {
      case 'help':
        return <dl className="help">{HELP.map(([name, what]) => <div key={name}><dt>{name}</dt><dd>{what}</dd></div>)}</dl>
      case 'about':
      case 'whoami':
        return FILES['about.md']
      case 'fetch':
      case 'fastfetch':
      case 'neofetch':
        return <Fetch />
      case 'ls':
        return /^(\.\/|~\/)?portfolio\/?$/.test(about) ? ARTICLES.map(({ slug }) => `${slug}.md`).join('  ') : about ? `ls: ${about}: no such folder` : 'about.md  credits.md  portfolio/'
      case 'cat': {
        const name = about.replace(/^(\.\/|~\/)/, '')
        return FILES[name] ?? FILES[`portfolio/${name}`] ?? (about ? `cat: ${about}: no such file` : 'cat: which file? Try ls')
      }
      case 'open': {
        const name = about.replace(/^portfolio\/|\.md$/g, '')
        if (!isPage(name)) return `open: which page? start, ${MAIN.join(', ')}`
        system.openPage(name)
        return `Opened ${PAGES[name].title} in the browser.`
      }
      case 'git':
        return rest[0] === 'log' ? <ul className="log">{HISTORY.map(([date, title]) => <li key={date + title}><span>{date}</span> {title}</li>)}</ul> : 'git: only git log works here. No force pushes today.'
      case 'contact':
        return <><a href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>{'  '}<a href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a></>
      case 'piano':
      case 'radio':
      case 'rain':
      case 'lamp':
        system.room(command)
        return { piano: 'Off to the piano.', radio: 'Live from Bandung. Again for the next station.', rain: 'Rain in the headphones: switched.', lamp: 'Click. Go back to the desk to see it.' }[command]
      case 'ps4':
        system.room('console')
        return 'One game. Just one.'
      case 'sudo':
        return 'Place your finger on the fingerprint reader…\nSorry, that is not Dimas’s finger.'
      case 'exit':
        system.leave()
        return 'See you.'
      default:
        return `${command}: not found. Type help to see what works.`
    }
  }
  const enter = () => {
    const line = words.trim()
    setWords('')
    setRecall(0)
    if (!line) return
    setPast([...past, line])
    if (line === 'clear') setLines([])
    else setLines([...lines, <span className="typed">{line}</span>, answer(line)])
  }

  return (
    <div className="terminal" onClick={() => !getSelection()?.toString() && input.current?.focus({ preventScroll: true })}>
      <div aria-live="polite">{lines.map((line, i) => <div key={i} className="line">{line}</div>)}</div>
      <label className="prompt">
        <span aria-hidden="true">~ ❯</span>
        <input
          ref={input} id="terminal-line" aria-label="Type a command" autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" value={words}
          onChange={(e) => setWords(e.target.value)}
          onKeyDown={(e) => {
            const back = { ArrowUp: 1, ArrowDown: -1 }[e.key]
            if (e.key === 'Enter') enter()
            else if (back) {
              e.preventDefault()
              const now = Math.min(past.length, Math.max(0, recall + back))
              setRecall(now)
              setWords(now ? past[past.length - now] : '')
            } else if (e.key === 'Tab' && words) {
              const match = [...COMMANDS, ...Object.keys(PAGES).map((it) => `open ${it}`), ...Object.keys(FILES).map((it) => `cat ${it}`)].find((it) => it.startsWith(words))
              if (match) {
                e.preventDefault()
                setWords(match)
              }
            }
          }}
        />
      </label>
      <div ref={end} />
    </div>
  )
}
