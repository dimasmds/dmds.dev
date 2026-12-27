import { useEffect, useRef, useState } from 'react'
import { type Progress, SAMPLES, STEPS, submit } from './grading'

const VERDICT = {
  passed: ['Passed', 'The student goes on to the next module.'],
  returned: ['Not yet', 'The student sees what to fix and can send it again.'],
  human: ['With a human now', 'A reviewer takes over, so the student is never stuck.'],
  blocked: ['Could not run', 'Your browser or this site does not allow it. Everything else on this page still works.'],
} as const

/** The visitor hands in homework and sees what Direviu does with it. */
export function Autograder() {
  const [code, setCode] = useState(SAMPLES[1].code)
  const [down, setDown] = useState(false)
  const [now, setNow] = useState<Progress | null>(null)
  const [busy, setBusy] = useState(false)
  const siteDown = useRef(false)
  siteDown.current = down
  const run = useRef<AbortController>(undefined)
  const log = useRef<HTMLOListElement>(null)
  useEffect(() => () => run.current?.abort(), [])
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [now?.lines.length])

  const send = () => {
    run.current?.abort()
    const mine = (run.current = new AbortController())
    setBusy(true)
    submit(code, () => siteDown.current, (it) => !mine.signal.aborted && setNow({ ...it }), mine.signal)
      .catch((error) => {
        if (!mine.signal.aborted) throw error
      })
      .finally(() => run.current === mine && setBusy(false))
  }
  const choose = (sample: string) => {
    run.current?.abort()
    setBusy(false)
    setNow(null)
    setCode(sample)
  }
  const verdict = now?.outcome && VERDICT[now.outcome]

  return (
    <section className="demo" aria-label="Try the autograder">
      <h2>Be the student</h2>
      <p>The assignment: write <code>average(scores)</code>. It returns the average of a list of numbers, and 0 for an empty list.</p>
      <div className="choices" role="group" aria-label="Example answers">
        {SAMPLES.map(({ name, code: sample }) => <button key={name} aria-pressed={sample === code} onClick={() => choose(sample)}>{name}</button>)}
      </div>
      <textarea id="demo-code" aria-label="Your code" value={code} rows={8} spellCheck={false} autoCapitalize="none" autoComplete="off" onChange={(e) => setCode(e.target.value)} />
      <div className="send">
        <button className="go" disabled={busy} onClick={send}>{busy ? 'Reviewing…' : now ? 'Submit again' : 'Submit'}</button>
        <label><input id="demo-down" type="checkbox" checked={down} onChange={(e) => setDown(e.target.checked)} /> Take the website down</label>
      </div>

      <ol className="line" aria-label="Where the submission is">
        {STEPS.map((step, i) => <li key={step} data-state={!now ? undefined : i < now.step || now.outcome === 'passed' ? 'past' : i === now.step ? 'now' : undefined}>{step}</li>)}
      </ol>
      <ol className="log" ref={log} aria-live="polite">
        {now ? now.lines.map(({ text, tone }, i) => <li key={i} data-tone={tone}>{text}</li>) : <li>Nothing sent yet.</li>}
      </ol>
      {verdict && (
        <div className="verdict" data-outcome={now.outcome}>
          <h3>{verdict[0]}</h3>
          <p>{verdict[1]}</p>
          {now.checks && <ul>{now.checks.map(({ key, passed, note }) => <li key={key} data-passed={passed}>{note}</li>)}</ul>}
          {now.report && <details><summary>report.json</summary><pre>{JSON.stringify(now.report, null, 2)}</pre></details>}
        </div>
      )}
      <p className="source">A small copy of the real thing. Your code runs in your own browser and is sent nowhere.</p>
    </section>
  )
}
