import '@fontsource-variable/schibsted-grotesk/wght.css'
import { type FormEvent, type PointerEvent as Press, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { burst } from './burst'
import { Face, nameOf } from './people'
import { Receipt } from './Receipt'
import { type Card, type Column, COLUMNS, STAGES, table } from './table'
import './cards.css'

type Props = {
  open: boolean
  /** It is light in the room. */
  day: boolean
  onLeave: () => void
  /** A card went through the wormhole, to the cup on the desk. */
  onCoffee: () => void
}
type Over = { column: Column; index: number } | 'wormhole' | null

const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches
const EASE = 'cubic-bezier(0.3, 0.75, 0.25, 1)'
const HOLD = 190 // milliseconds with a finger on a card before it comes along, so that the page can still be scrolled
const EDGE = 70 // pixels from the edge where the page starts to move along

const Spiral = () => (
  <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M12 12.500a1 1 0 0 1-1.500-1.300 2.700 2.700 0 0 1 4.700 1.500 4 4 0 0 1-6.800 2.600 5.300 5.300 0 0 1 3.200-9 6.900 6.900 0 0 1 7.400 7.600 8.500 8.500 0 0 1-8.900 7.200 9.400 9.400 0 0 1-7.700-5.500" />
  </svg>
)

/** The card table on the MacBook. Stays as it was left when the visitor gets up and comes back. */
export default function CardTable({ open, day, onLeave, onCoffee }: Props) {
  const version = useSyncExternalStore(table.watch, table.look)
  const root = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const cursor = useRef<HTMLDivElement>(null)
  const wormhole = useRef<HTMLButtonElement>(null)
  const [shown, setShown] = useState<Column | null>(null) // of the two at the side
  const [reading, setReading] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [lifted, setLifted] = useState<string | null>(null)
  const [over, setOver] = useState<Over>(null)
  const [receipt, setReceipt] = useState(0)

  const cardOf = (id: string) => root.current?.querySelector<HTMLElement>(`[data-card="${id}"]`)
  const columnOf = (column: Column) => root.current?.querySelector<HTMLElement>(`[data-column="${column}"]`)

  // --- Cards slide to their new place ---
  const before = useRef<Map<string, DOMRect> | null>(null)
  /** Where all cards are now. Those in a closed column are where the column is. */
  const measure = useCallback(() => {
    const places = new Map<string, DOMRect>()
    for (const card of table.cards) {
      const rect = (cardOf(card.id) ?? columnOf(card.column))?.getBoundingClientRect()
      if (rect) places.set(card.id, rect)
    }
    return places
  }, [])
  const columnsBefore = useRef(new Map(table.cards.map((card) => [card.id, card.column])))
  useEffect(() => table.watch(() => {
    // The table has changed already, the page has not.
    if (before.current) return
    const places = new Map<string, DOMRect>()
    for (const [id, column] of columnsBefore.current) {
      const rect = (cardOf(id) ?? columnOf(column))?.getBoundingClientRect()
      if (rect) places.set(id, rect)
    }
    before.current = places
  }), [])
  useLayoutEffect(() => {
    const old = before.current
    before.current = null
    columnsBefore.current = new Map(table.cards.map((card) => [card.id, card.column]))
    if (!open) return
    root.current?.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => card.getAnimations().forEach((it) => it.id === 'slide' && it.cancel()))
    const now = measure()
    if (old && !CALM) {
      for (const [id, to] of now) {
        const from = old.get(id)
        const card = cardOf(id)
        if (!from) {
          card?.animate([{ opacity: 0, scale: 0.9 }, {}], { duration: 260, easing: EASE })
          continue
        }
        const [x, y] = [from.left - to.left, from.top - to.top]
        if (Math.hypot(x, y) < 2) continue
        const far = Math.hypot(x, y) > 150
        if (card) {
          if (far) card.style.zIndex = '5'
          const slide = card.animate([{ translate: `${x}px ${y}px` }, { translate: '0 0' }], { id: 'slide', duration: far ? 650 : 300, easing: EASE })
          slide.onfinish = slide.oncancel = () => (card.style.zIndex = '')
        } else if (layer.current && from.width > 60) {
          // Into a closed column.
          const ghost = document.createElement('div')
          ghost.className = 'card ghost'
          ghost.textContent = table.find(id)?.title ?? ''
          Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, minHeight: `${from.height}px` })
          layer.current.append(ghost)
          const goal = `${to.left + to.width / 2 - from.left - from.width / 2}px ${to.top + Math.min(to.height / 2, 90) - from.top - from.height / 2}px`
          ghost.animate([{ translate: '0 0', scale: 1 }, { translate: goal, scale: 0.25, opacity: 0.3 }], { duration: 480, easing: EASE }).onfinish = () => ghost.remove()
        }
      }
    }
    // Hermes goes where its card goes.
    const { at } = table.hermes
    const place = at && now.get(at)
    if (cursor.current && sheet.current && place) {
      const { left, top } = sheet.current.getBoundingClientRect()
      const [x, y] = [place.left + Math.min(place.width * 0.62, 170), place.top + Math.min(place.height * 0.6, 46)]
      cursor.current.style.translate = `${x - left + sheet.current.scrollLeft}px ${y - top + sheet.current.scrollTop}px`
      cursor.current.hidden = false
    }
  }, [version, open, shown, adding, measure])

  // --- What cards do by themselves ---
  useEffect(() => {
    table.onHappening = (it) => {
      if (it.what === 'receipt') return setReceipt(it.attempt)
      const done = columnOf('done')?.getBoundingClientRect()
      if (done && layer.current && !CALM) burst(layer.current, done.left + Math.min(done.width / 2, 80), done.top + Math.min(done.height / 2, 90), it.card.about === 'Kopi Ketuk')
    }
    return () => (table.onHappening = undefined)
  }, [])
  useEffect(() => {
    table.busy = !!lifted || !!reading || adding
  }, [lifted, reading, adding])

  // --- Taking a card along ---
  const swallow = (from?: DOMRect, card?: HTMLElement) => {
    const hole = wormhole.current?.querySelector('svg')
    const to = hole?.getBoundingClientRect()
    hole?.animate([{ rotate: '0deg' }, { rotate: '-720deg' }], { duration: 900, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' })
    if (card && from && to) card.animate([{}, { translate: `${to.left + to.width / 2 - from.left - from.width / 2}px ${to.top + to.height / 2 - from.top - from.height / 2}px`, scale: 0, rotate: '-400deg' }], { duration: CALM ? 0 : 620, easing: 'ease-in', fill: 'forwards' }).onfinish = () => card.remove()
    setTimeout(onCoffee, CALM ? 0 : 700)
  }
  const dragged = useRef(false)
  const letGo = useRef<(() => void) | null>(null)
  useEffect(() => () => letGo.current?.(), [])
  const take = (e: Press<HTMLElement>, card: Card) => {
    if (e.button || !e.isPrimary || letGo.current) return
    dragged.current = false
    const source = e.currentTarget
    const touch = e.pointerType !== 'mouse'
    const start = { x: e.clientX, y: e.clientY }
    let at = { ...start }
    let ghost: HTMLElement | null = null
    let grip = { x: 0, y: 0 }
    let goal: Over = null
    let frame = 0

    const aim = (): Over => {
      const under = document.elementFromPoint(at.x, at.y)
      if (under?.closest('.wormhole')) return 'wormhole'
      const column = under?.closest<HTMLElement>('[data-column]')
      if (!column) return null
      const others = [...column.querySelectorAll<HTMLElement>('[data-card]')].filter((it) => it.dataset.card !== card.id).map((it) => it.getBoundingClientRect())
      const side = others.length > 1 && Math.abs(others[0].top - others[1].top) < 4
      const index = others.filter((it) => (side ? it.left + it.width / 2 < at.x : it.top + it.height / 2 < at.y)).length
      return { column: column.dataset.column as Column, index }
    }
    const follow = () => {
      if (!ghost) return
      ghost.style.translate = `${at.x - grip.x}px ${at.y - grip.y}px`
      const next = aim()
      if (JSON.stringify(next) !== JSON.stringify(goal)) setOver((goal = next))
    }
    /** The page moves along when the card is held at its upper or lower edge. */
    const along = () => {
      const page = sheet.current
      if (!ghost || !page) return
      const { top, bottom } = page.getBoundingClientRect()
      const pull = at.y < top + EDGE ? at.y - top - EDGE : at.y > bottom - EDGE ? at.y - bottom + EDGE : 0
      if (pull) {
        page.scrollTop += pull / 7
        follow()
      }
      frame = requestAnimationFrame(along)
    }
    const lift = () => {
      const rect = source.getBoundingClientRect()
      grip = { x: start.x - rect.left, y: start.y - rect.top }
      ghost = source.cloneNode(true) as HTMLElement
      ghost.classList.add('ghost', 'held')
      ghost.removeAttribute('data-card')
      ghost.style.width = `${rect.width}px`
      layer.current?.append(ghost)
      dragged.current = true
      setLifted(card.id)
      follow()
      along()
    }
    const hold = touch ? setTimeout(lift, HOLD) : undefined
    const move = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return
      at = { x: m.clientX, y: m.clientY }
      const far = Math.hypot(at.x - start.x, at.y - start.y)
      if (ghost) follow()
      else if (touch) far > 9 && end()
      else if (far > 5) lift()
    }
    const still = (t: TouchEvent) => ghost && t.cancelable && t.preventDefault() // no scrolling meanwhile
    const end = () => {
      clearTimeout(hold)
      cancelAnimationFrame(frame)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', cancel)
      removeEventListener('touchmove', still)
      letGo.current = null
      setLifted(null)
      setOver(null)
    }
    const finish = (to: Over) => {
      const [held, was] = [ghost, table.find(card.id)]
      end()
      if (!held || !was) return held?.remove()
      const rect = held.getBoundingClientRect()
      if (to === 'wormhole') return swallow(rect, held)
      held.remove()
      const { column, index } = to ?? { column: was.column, index: table.within(was.column).indexOf(was) }
      before.current = measure().set(card.id, new DOMRect(at.x - grip.x, at.y - grip.y, rect.width, rect.height))
      table.busy = false
      table.move(card.id, column, index)
    }
    const up = (u: PointerEvent) => {
      if (u.pointerId === e.pointerId) finish(goal)
    }
    const cancel = (u: PointerEvent) => {
      if (u.pointerId === e.pointerId) finish(null)
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', cancel)
    addEventListener('touchmove', still, { passive: false })
    letGo.current = () => finish(null)
  }

  // --- Keys, and what is open ---
  const close = useCallback(() => {
    const card = reading && cardOf(reading)
    setReading(null)
    if (card) card.focus({ preventScroll: true })
    else root.current?.focus({ preventScroll: true })
  }, [reading])
  useEffect(() => {
    if (open) root.current?.focus({ preventScroll: true })
    else letGo.current?.()
  }, [open])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (letGo.current) letGo.current()
      else if (reading) close()
      else if (adding) setAdding(false)
      else if (shown) setShown(null)
      else onLeave()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [open, reading, adding, shown, close, onLeave])
  const add = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const title = String(new FormData(e.currentTarget).get('title')).trim()
    setAdding(false)
    if (title) table.add(title)
  }

  const cardsIn = (column: Column) => {
    const all = table.within(column).map((card) => (
      <button key={card.id} className="card" data-card={card.id} data-lifted={lifted === card.id || undefined} onPointerDown={(e) => take(e, card)} onContextMenu={(e) => e.preventDefault()} onClick={() => !dragged.current && setReading(card.id)}>
        <span className="title">{card.title}</span>
        <Face who={card.who} />
        <span className="facts">
          <span>{card.about} · {card.on}</span>
          {card.steps && <span className={card.steps[0] === card.steps[1] ? 'steps all' : 'steps'}>✓ {card.steps.join('/')}</span>}
        </span>
        {card.remark && <span className="remark">{card.remark}</span>}
      </button>
    ))
    if (over && over !== 'wormhole' && over.column === column && lifted) {
      const others = table.within(column).filter((card) => card.id !== lifted)
      const next = others[over.index]
      all.splice(next ? table.within(column).indexOf(next) : all.length, 0, <span key="slot" className="slot" />)
    }
    return all
  }
  const over_ = (column: Column) => (over && over !== 'wormhole' && over.column === column) || undefined
  const count = (column: Column) => <small>({table.within(column).length})</small>
  const aside = (column: 'notnow' | 'done') => (
    <section className="aside" data-column={column} data-over={over_(column)} data-open={shown === column || undefined}>
      <button className="name" aria-expanded={shown === column} onClick={() => setShown(shown === column ? null : column)}>{count(column)} <span>{COLUMNS[column]}</span></button>
      {shown === column && <div className="pile">{cardsIn(column)}</div>}
    </section>
  )
  const { says, grabs } = table.hermes
  const read = table.find(reading)

  return (
    <div className="table" data-look={day ? 'light' : 'dark'} data-dragging={!!lifted || undefined} ref={root} tabIndex={-1} role="application" aria-label="Card table">
      <header className="strip">
        <span>Platform, coffee &amp; robots</span>
        <button className="leave" onClick={onLeave}>Back to the desk</button>
      </header>
      <div className="sheet" ref={sheet}>
        <div className="top">
          <h1>What’s cooking</h1>
          <button className="add" onClick={() => setAdding(true)}><b aria-hidden="true">+</b> Add a card</button>
          <button className="wormhole" ref={wormhole} data-over={over === 'wormhole' || undefined} onClick={() => swallow()}>
            <span>Send to <strong>Desk › Coffee break</strong></span><Spiral />
          </button>
        </div>
        <div className="band">
          <section className="triage" data-column="triage" data-over={over_('triage')}>
            <h2>{COLUMNS.triage} {count('triage')}</h2>
            <div className="pile">
              {adding && (
                <form className="card new" onSubmit={add}>
                  <input name="title" maxLength={70} autoFocus autoComplete="off" enterKeyHint="done" aria-label="Name of the card" placeholder="Name this card…" onBlur={(e) => !e.currentTarget.value.trim() && setAdding(false)} />
                  <button className="add">Add</button>
                </form>
              )}
              {cardsIn('triage')}
            </div>
          </section>
          {aside('notnow')}
        </div>
        <div className="band">
          <div className="stages">
            {STAGES.map((column) => (
              <section key={column} className="stage" data-column={column} data-over={over_(column)}>
                <h2>{COLUMNS[column]} {count(column)}</h2>
                <div className="pile">{cardsIn(column)}</div>
              </section>
            ))}
          </div>
          {aside('done')}
        </div>
        <div className="hermes" ref={cursor} data-grabs={grabs || undefined} aria-hidden="true" hidden>
          <svg viewBox="0 0 20 22" width="20" height="22"><path d="M2 1.500 17.500 11l-7 1.700L7 19.500z" /></svg>
          <span>{says || 'Hermes'}</span>
        </div>
      </div>
      <p className="heard" aria-live="polite">{says && `Hermes: ${says}`}</p>
      <div className="layer" ref={layer} />
      {receipt > 0 && <Receipt key={receipt} attempt={receipt} onGone={() => setReceipt(0)} />}
      {read && (
        <div className="veil" onClick={(e) => e.target === e.currentTarget && close()}>
          <article className="open" data-of={read.column} role="dialog" aria-modal="true" aria-label={read.title}>
            <p className="where">{COLUMNS[read.column]}</p>
            <h2>{read.title}</h2>
            <p className="by"><Face who={read.who} /> {nameOf(read.who)} · {read.about} · {read.on}</p>
            <p>{read.note}</p>
            {read.remark && <p className="remark">{read.remark}</p>}
            <p className="along" id="along">Move along to…</p>
            <div className="moves" role="group" aria-labelledby="along">
              {(Object.keys(COLUMNS) as Column[]).filter((column) => column !== read.column).map((column) => (
                <button key={column} data-of={column} onClick={() => {
                  close()
                  table.busy = false
                  table.move(read.id, column)
                }}>{COLUMNS[column]}</button>
              ))}
            </div>
            <button className="shut" onClick={close} autoFocus aria-label="Close the card">
              <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg>
            </button>
          </article>
        </div>
      )}
    </div>
  )
}
