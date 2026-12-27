/**
 * The card table on the MacBook: what is on it, and who moves it. All of it really happened, told in a few words;
 * the dates are those of the work. Nothing is kept: the next visitor finds the table as it was.
 */

export const COLUMNS = {
  triage: 'Triage',
  notnow: 'Not now',
  thinking: 'Figuring it out',
  brewing: 'Brewing',
  review: 'Human review',
  done: 'Done',
}
export type Column = keyof typeof COLUMNS
export const STAGES: Column[] = ['thinking', 'brewing', 'review']

export type Who = 'dimas' | 'team' | 'hermes' | 'you'
export type Card = {
  id: string
  column: Column
  title: string
  about: string
  on: string
  who: Who
  note: string
  /** What happened to it here. */
  remark?: string
  /** Of the tries that are left. */
  steps?: [number, number]
  /** Has a will of its own. */
  quirk?: 'logo' | 'flaky' | 'robot'
}

const [PLATFORM, COFFEE, ROBOTS] = ['Platform', 'Kopi Ketuk', 'AI agents']
const chores = ['Remove an old feature toggle', 'Remove another old feature toggle', 'Remove yet another old feature toggle', 'Remove one more. How many are there?', 'Remove the toggle that toggles nothing']

const START: Omit<Card, 'id'>[] = [
  { column: 'triage', title: chores[0], about: ROBOTS, on: 'Dec 24', who: 'hermes', quirk: 'robot', note: 'One toggle, one pull request. Hermes does the boring part, a human says yes.' },
  { column: 'triage', title: 'The test that only fails sometimes', about: PLATFORM, on: 'Dec 21', who: 'dimas', quirk: 'flaky', note: 'Passes here. Fails there. Passes again.' },
  { column: 'notnow', title: 'A photobooth', about: COFFEE, on: 'Jun 11', who: 'dimas', note: 'Pay, pose, print. On a tablet, all by itself.' },
  { column: 'thinking', title: 'What may a robot merge on its own?', about: ROBOTS, on: 'Dec 3', who: 'dimas', note: 'Small and boring changes, so far. Another robot rates the risk, and a human still ticks the box.' },
  { column: 'brewing', title: 'Print our logo on the receipt', about: COFFEE, on: 'Aug 23', who: 'dimas', quirk: 'logo', steps: [0, 3], note: 'One tiny Bluetooth printer. 19 pull requests in two days.' },
  { column: 'brewing', title: 'One front end instead of many', about: PLATFORM, on: 'Dec 17', who: 'dimas', note: 'Classroom, dashboard, marketing pages: all moving in together.' },
  { column: 'review', title: 'New PHP under the majestic monolith', about: PLATFORM, on: 'Aug 11', who: 'team', note: 'The team swaps the engine while the car is driving.' },
  { column: 'done', title: 'A sandbox for pull requests', about: PLATFORM, on: 'Dec 16', who: 'dimas', note: 'Add a label, get a preview to click around in.' },
  { column: 'done', title: 'Say goodbye to the old classroom', about: PLATFORM, on: 'Dec 13', who: 'dimas', note: 'Over 33,000 lines lighter.' },
  { column: 'done', title: 'Let a robot chase forgotten cards', about: ROBOTS, on: 'Oct 26', who: 'hermes', note: 'Once a week it looks for cards nobody touched, and nudges.' },
  { column: 'done', title: 'A spare brain for Hermes', about: ROBOTS, on: 'Oct 15', who: 'dimas', note: 'For when the first one runs out of tokens.' },
  { column: 'done', title: 'Get Hermes its own GitHub account', about: ROBOTS, on: 'Oct 10', who: 'dimas', note: 'It used to borrow mine.' },
  { column: 'done', title: 'Let a robot plan who is on duty', about: ROBOTS, on: 'Oct 5', who: 'hermes', note: 'A new list every week. No spreadsheet was harmed.' },
  { column: 'done', title: 'What does one cup really cost?', about: COFFEE, on: 'Jul 25', who: 'dimas', note: 'Beans, milk, cup, lid. The app does the maths now.' },
  { column: 'done', title: 'A QR code that knows the price', about: COFFEE, on: 'May 23', who: 'dimas', note: 'Scan, pay, done. No typing the amount.' },
  { column: 'done', title: 'Sell coffee without internet', about: COFFEE, on: 'Jan 1', who: 'dimas', note: 'Orders wait on the device, and sync later.' },
]

export type Happening =
  | { what: 'party'; card: Card }
  | { what: 'receipt'; attempt: number }
/** Where Hermes is, and what it says. */
export type Hermes = { at: string | null; says: string; grabs: boolean }

export class Table {
  cards: Card[] = START.map((card, i) => ({ ...card, id: `c${i}` }))
  hermes: Hermes = { at: null, says: '', grabs: false }
  /** The visitor has something in the hand, or is reading: Hermes waits. */
  busy = false
  onHappening?: (it: Happening) => void
  version = 0
  private watchers = new Set<() => void>()
  private made = START.length
  private chore = 0
  private timers = new Set<ReturnType<typeof setTimeout>>()
  private work?: ReturnType<typeof setTimeout>
  private since = new Map<string, number>()
  private quiet = Infinity

  readonly watch = (watcher: () => void) => {
    this.watchers.add(watcher)
    return () => void this.watchers.delete(watcher)
  }
  readonly look = () => this.version

  within(column: Column) {
    return this.cards.filter((card) => card.column === column)
  }
  find(id: string | null) {
    return this.cards.find((card) => card.id === id)
  }

  private changed() {
    this.version++
    for (const watcher of this.watchers) watcher()
  }
  private later(seconds: number, then: () => void) {
    const timer = setTimeout(() => {
      this.timers.delete(timer)
      then()
    }, seconds * 1000)
    this.timers.add(timer)
  }

  /** `index`: its place among the other cards of the column. */
  private put(id: string, column: Column, index = 0, more: Partial<Card> = {}) {
    const old = this.find(id)
    if (!old) return
    const rest = this.cards.filter((card) => card !== old)
    const next = rest.filter((card) => card.column === column)[index]
    const at = next ? rest.indexOf(next) : rest.length
    this.cards = [...rest.slice(0, at), { ...old, ...more, column }, ...rest.slice(at)]
    if (old.column !== column) this.since.set(id, Date.now())
    this.changed()
  }

  /** The visitor puts a card somewhere. */
  move(id: string, column: Column, index = 0) {
    const card = this.find(id)
    if (!card) return
    const robot = card.quirk === 'robot'
    this.quiet = Date.now() // the visitor comes first
    if (column !== 'done' || card.column === 'done') return this.put(id, column, index)
    if (robot && card.column !== 'review') {
      this.put(id, 'review', 0)
      return this.say(id, 'review first :)')
    }
    this.put(id, 'done', index, { remark: undefined })
    const still = () => this.find(id)?.column === 'done'
    if (card.quirk === 'logo') {
      const attempt = Math.min(3, card.steps![0] + 1)
      this.onHappening?.({ what: 'receipt', attempt })
      if (attempt === 3) {
        this.put(id, 'done', index, { steps: [3, 3], quirk: undefined, remark: 'It prints!' })
        this.later(1.8, () => this.onHappening?.({ what: 'party', card }))
      } else this.later(3.4, () => still() && this.put(id, 'brewing', 0, { steps: [attempt, 3], remark: attempt === 1 ? 'That is not our logo.' : 'Now there is no logo at all.' }))
    } else if (card.quirk === 'flaky') {
      this.later(1.5, () => {
        if (!still()) return
        // It would not be flaky if it did not depend on luck.
        if (Math.random() < 0.6) this.put(id, 'triage', 0, { remark: 'Failed again. Same code.' })
        else {
          this.put(id, 'done', index, { remark: 'Passed. Nobody move.' })
          this.onHappening?.({ what: 'party', card })
        }
      })
    } else {
      this.onHappening?.({ what: 'party', card })
      if (robot) this.say(null, 'thanks, human')
    }
  }

  add(title: string) {
    const id = `c${this.made++}`
    this.cards = [{ id, column: 'triage', title, about: 'You', on: 'just now', who: 'you', quirk: 'robot', note: 'Hermes is on it. No promises.' }, ...this.cards]
    this.since.set(id, Date.now())
    this.changed()
  }

  // --- Hermes ---
  private say(at: string | null, says: string, grabs = false) {
    const now = (this.hermes = { at, says, grabs })
    this.changed()
    if (says) this.later(2.6, () => this.hermes === now && this.say(at, ''))
  }

  /** Hermes works as long as someone is near enough to see it. */
  awake(on: boolean) {
    clearInterval(this.work)
    if (!on) return
    this.quiet = Date.now()
    this.work = setInterval(() => !this.busy && !document.hidden && this.step(), 900)
  }

  /** One thing at a time. */
  private step() {
    const now = Date.now()
    if (now - this.quiet < 2600) return
    const mine = this.cards.filter((card) => card.quirk === 'robot')
    const waited = (card: Card) => (now - (this.since.get(card.id) ?? 0)) / 1000
    const take = (card: Card, column: Column, says: string, more?: Partial<Card>) => {
      this.quiet = now
      this.say(card.id, says, true)
      this.later(0.9, () => {
        const still = this.find(card.id)
        if (!this.busy && still?.column === card.column) this.put(card.id, column, 0, more)
        this.later(0.8, () => this.hermes.at === card.id && this.hermes.grabs && this.say(card.id, column === 'review' ? 'your turn' : ''))
      })
    }
    for (const card of mine) {
      if (card.column === 'triage' && waited(card) > 1.5 && !mine.some((c) => c.column === 'brewing')) return take(card, 'brewing', card.who === 'you' ? 'ooh, a new one' : 'on it')
      if ((card.column === 'brewing' || card.column === 'thinking') && waited(card) > 6) return take(card, 'review', 'done, I think', { remark: 'Needs a human.' })
      if (card.column === 'notnow' && waited(card) > 9) return take(card, 'triage', 'found this one')
    }
    // There is always one more.
    if (!mine.some((card) => card.column !== 'done') && waited([...mine].sort((a, b) => waited(a) - waited(b))[0]) > 6) {
      this.chore = Math.min(this.chore + 1, chores.length - 1)
      const id = `c${this.made++}`
      this.cards = [{ ...(START[0] as Card), id, title: chores[this.chore], on: 'just now' }, ...this.cards]
      this.since.set(id, now)
      this.quiet = now
      this.say(id, 'found another one')
    }
  }
}

export const table = new Table()
