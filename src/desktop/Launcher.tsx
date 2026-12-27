import { useEffect, useRef, useState } from 'react'
import notebooks from 'virtual:notebooks'
import { ICON } from './icons'
import { MAIN, PAGES } from './pages'
import { APPS, type AppName, type RoomAction, type System } from './system'

const ROOM: [RoomAction, string][] = [
  ['piano', 'Play the piano'],
  ['radio', 'Bandung radio, next station'],
  ['rain', 'Rain in the headphones, on or off'],
  ['lamp', 'Desk lamp, on or off'],
  ['day', 'Another time of day'],
  ['console', 'Switch on the PS4'],
]

/** Finds apps, pages and things in the room. */
export function Launcher({ system, onClose }: { system: System; onClose: () => void }) {
  const [words, setWords] = useState('')
  const [chosen, setChosen] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const all = [
    ...(Object.keys(APPS) as AppName[]).map((app) => ({ name: APPS[app].title, kind: 'App', icon: ICON[app], run: () => system.openApp(app) })),
    ...MAIN.map((page) => ({ name: PAGES[page].title, kind: 'Page', icon: ICON.page, run: () => system.openPage(page) })),
    ...ROOM.map(([action, name]) => ({ name, kind: 'Room', icon: ICON.room, run: () => system.room(action) })),
    // Many, so only for those who are looking for something.
    ...(words.trim() ? notebooks : []).map(({ slug, title }) => ({ name: title, kind: 'Notebook', icon: ICON.page, run: () => system.openPage(`notebooks/${slug}`) })),
  ]
  const found = all.filter(({ name, kind }) => `${name} ${kind}`.toLowerCase().includes(words.trim().toLowerCase()))
  const run = (i: number) => {
    onClose()
    found[i]?.run()
  }
  useEffect(() => {
    list.current?.children[chosen]?.scrollIntoView({ block: 'nearest' })
  }, [chosen])
  return (
    <div className="shade" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="launcher" role="dialog" aria-label="Apps">
        <input
          id="launcher-words" aria-label="Search apps and pages" placeholder="Search apps, pages and the room" autoComplete="off" spellCheck={false} autoFocus={matchMedia('(pointer: fine)').matches} value={words}
          onChange={(e) => { setWords(e.target.value); setChosen(0) }}
          onKeyDown={(e) => {
            const way = { ArrowDown: 1, ArrowUp: -1 }[e.key]
            if (way && found.length) {
              e.preventDefault()
              setChosen((chosen + way + found.length) % found.length)
            } else if (e.key === 'Enter') run(chosen)
          }}
        />
        <ul ref={list}>
          {found.map(({ name, kind, icon }, i) => (
            <li key={name}><button data-chosen={i === chosen || undefined} onPointerMove={() => setChosen(i)} onClick={() => run(i)}>{icon}<span>{name}</span><small>{kind}</small></button></li>
          ))}
          {!found.length && <li className="none">Nothing called “{words}” here.</li>}
        </ul>
      </div>
    </div>
  )
}
