import { useState } from 'react'

type Level = 'Low' | 'Medium' | 'High'
const CHANGES: { title: string; diff: string[]; level: Level; why: string }[] = [
  {
    title: 'Fix a typo on the certificate page',
    diff: ['- Congratulation, you passed!', '+ Congratulations, you passed!'],
    level: 'Low',
    why: 'Only a text changes. If it is wrong, nobody loses anything and it is fixed in a minute.',
  },
  {
    title: 'Let students search their courses',
    diff: ["+ $query->where('title', 'like', \"%{$search}%\");"],
    level: 'Medium',
    why: 'It is useful and easy to undo, but it can be slow on a large table. Someone should look at that query first.',
  },
  {
    title: 'Keep people logged in after they change their password',
    diff: ['- $user->tokens()->delete();', '+ // keep the other sessions'],
    level: 'High',
    why: 'If a password was stolen, the thief now stays logged in. One small line, but a serious risk.',
  },
]
const ROUTES: Record<Level, string> = {
  Low: 'Both say low: it is merged once every check passes, and people read it afterwards.',
  Medium: 'Both say medium: a person reviews and approves it first.',
  High: 'Both say high: a person reviews and approves it first.',
}
const LEVELS: Level[] = ['Low', 'Medium', 'High']

/** The visitor rates a change before they see what the reviewer thinks. */
export function Risk() {
  const [at, setAt] = useState(0)
  const [guess, setGuess] = useState<Level | null>(null)
  const { title, diff, level, why } = CHANGES[at]
  return (
    <section className="demo" aria-label="Rate a change">
      <h2>How risky is this change?</h2>
      <p>This is how PR Preflight works. You say the risk first, then you see what the reviewer thinks.</p>
      <div className="change">
        <h3>{title}</h3>
        <pre>{diff.map((line) => <span key={line} data-sign={line[0]}>{line}{'\n'}</span>)}</pre>
      </div>
      <div className="choices" role="group" aria-label="Your answer">
        {LEVELS.map((it) => <button key={it} aria-pressed={it === guess} disabled={guess !== null && it !== guess} onClick={() => setGuess(it)}>{it}</button>)}
      </div>
      {guess && (
        <div className="verdict" data-outcome={guess === level ? 'passed' : 'returned'} role="status">
          <h3>{guess === level ? `The reviewer agrees: ${level.toLowerCase()}` : `The reviewer says ${level.toLowerCase()}`}</h3>
          <p>{why}</p>
          <p>{guess === level ? ROUTES[level] : 'You two disagree, so it never merges by itself. A person reads the code and decides.'}</p>
          <button onClick={() => { setAt((at + 1) % CHANGES.length); setGuess(null) }}>{at === CHANGES.length - 1 ? 'Start over' : 'Another one'}</button>
        </div>
      )}
      <p className="source">Made-up changes, with answers I wrote for this page.</p>
    </section>
  )
}
