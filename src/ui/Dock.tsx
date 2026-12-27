import { type ReactNode, useLayoutEffect, useRef } from 'react'

const draw = (d: string) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)
export const ICONS: Record<string, ReactNode> = {
  Room: draw('M4 11.5 12 5l8 6.5M6 10v9h12v-9M10 19v-5h4v5'),
  Desk: draw('M3 11h18M5 11v8M19 11v8M8 4h8v5H8zM12 9v2'),
  Shelf: draw('M5 4v16M9 4v16M5 4h4M5 20h4M9 7h4v13H9M13.5 8.5l3.6-1 3.2 11.4-3.6 1z'),
  Piano: draw('M4 5h16v14H4zM9 5v14M15 5v14M7.6 5v7h2.8V5M13.6 5v7h2.8V5'),
  Pins: draw('M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16'),
  Window: draw('M5 4h14v16H5zM12 4v16M5 12h14'),
  Day: draw('M12 8.2a3.8 3.8 0 1 0 .01 0M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4'),
  Lamp: draw('M9 20h8M13 20v-3L6.5 10.5 11 5M9.2 3.2l5 5M15 5.5l-3.2 3.4 5.4 1.3z'),
}

type Props<T extends string> = {
  label: string
  places: { id: T; name: string }[]
  at?: T
  main?: boolean
  onGo: (place: T) => void
  children?: ReactNode
}

/** A row of places; the light behind the current one slides along. */
export function Dock<T extends string>({ label, places, at, main, onGo, children }: Props<T>) {
  const row = useRef<HTMLElement>(null)
  const light = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const place = () => {
      const now = row.current?.querySelector<HTMLElement>('[data-place][aria-pressed="true"]')
      const mark = light.current!
      mark.style.opacity = now ? '1' : '0'
      if (!now) return
      mark.style.width = `${now.offsetWidth}px`
      mark.style.translate = `${now.offsetLeft}px 0`
      now.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    place()
    const watch = new ResizeObserver(place)
    watch.observe(row.current!)
    return () => watch.disconnect()
  }, [at, places.length])
  return (
    <nav className={main ? 'dock main' : 'dock'} aria-label={label} ref={row}>
      <span className="light" ref={light} />
      {places.map(({ id, name }) => (
        <button key={id} data-place aria-pressed={id === at} onClick={() => onGo(id)}>{main && ICONS[id]}<span>{name}</span></button>
      ))}
      {children}
    </nav>
  )
}
