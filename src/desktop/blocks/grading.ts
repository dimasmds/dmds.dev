/** One thing the grader looked at. */
export type Check = { key: string; passed: boolean; note: string }

export const SAMPLES = [
  {
    name: 'Works',
    code: `function average(scores) {
  if (scores.length === 0) return 0
  const total = scores.reduce((sum, score) => sum + score, 0)
  return total / scores.length
}`,
  },
  {
    name: 'Forgets something',
    code: `function average(scores) {
  let total = 0
  for (const score of scores) total += score
  return total / scores.length
}`,
  },
  {
    name: 'Never finishes',
    code: `function average(scores) {
  let i = 0
  while (i < scores.length) {
    // i never grows
  }
  return i
}`,
  },
]

/** Where a submission is. The same steps as in the real system. */
export const STEPS = ['Website', 'Publisher', 'Queue', 'Runner', 'Answer'] as const
export type Report = { is_passed: boolean; rating: number; checklist_keys: string[]; message: string }
export type Progress = { step: number; lines: { text: string; tone?: 'good' | 'bad' }[]; checks?: Check[]; report?: Report; outcome?: 'passed' | 'returned' | 'human' | 'blocked' }

const TRIES = 4
const PATIENCE = 2500 // milliseconds; ten minutes in the real system

/**
 * The grader: runs after the visitor's code, in a thread of its own in their browser, and nowhere else.
 * It is turned into text, so it can't use anything from outside itself.
 */
function grader() {
  const cases: [key: string, input: number[], expected: number][] = [
    ['averages-several-scores', [80, 90, 100], 90],
    ['averages-a-single-score', [7], 7],
    ['handles-decimals', [1, 2], 1.5],
    ['handles-an-empty-list', [], 0],
  ]
  const show = (value: unknown) => (typeof value === 'function' ? 'a function' : typeof value === 'string' ? `"${value}"` : String(value)).slice(0, 60)
  // @ts-expect-error written by the visitor
  const theirs = typeof average === 'function' ? (average as (scores: number[]) => unknown) : null
  self.postMessage(!theirs ? [{ key: 'has-a-function-average', passed: false, note: 'There is no function called average.' }] : cases.map(([key, input, expected]) => {
    const call = `average([${input.join(', ')}])`
    try {
      const got = theirs([...input])
      return { key, passed: got === expected, note: got === expected ? `${call} gives ${expected}` : `${call} should give ${expected}, but gives ${show(got)}` }
    } catch (error) {
      return { key, passed: false, note: `${call} stopped with an error: ${show((error as Error)?.message)}` }
    }
  }))
}

type Answer = Check[] | 'blocked' | 'late'

function grade(code: string, signal: AbortSignal) {
  return new Promise<Answer>((resolve) => {
    const source = URL.createObjectURL(new Blob([`${code}\n;(${grader})()`], { type: 'text/javascript' }))
    let worker: Worker | undefined
    const end = (answer: Answer) => {
      clearTimeout(timer)
      worker?.terminate()
      URL.revokeObjectURL(source)
      resolve(answer)
    }
    const timer = setTimeout(() => end('late'), PATIENCE)
    signal.addEventListener('abort', () => end('late'))
    try {
      worker = new Worker(source)
    } catch {
      return end('blocked')
    }
    worker.onmessage = ({ data }) => end(data)
    // Without a message it is the site that does not allow it, not a mistake in the code.
    worker.onerror = ({ message }) => end(message ? [{ key: 'starts', passed: false, note: `Your code could not start: ${message.replace(/^Uncaught /, '')}` }] : 'blocked')
  })
}

/** Takes one submission through everything, telling `onProgress` about each step. */
export async function submit(code: string, siteDown: () => boolean, onProgress: (now: Progress) => void, signal: AbortSignal) {
  const now: Progress = { step: 0, lines: [] }
  const wait = (ms: number) => new Promise<void>((resolve, reject) => {
    setTimeout(() => (signal.aborted ? reject(signal.reason) : resolve()), ms)
  })
  const say = async (text: string, tone?: 'good' | 'bad', ms = 420) => {
    signal.throwIfAborted()
    now.lines = [...now.lines, { text, tone }]
    onProgress({ ...now })
    await wait(ms)
  }
  const goTo = (step: number) => {
    now.step = step
  }

  await say('Submission received. Held, so no reviewer picks it up twice.', undefined, 700)
  goTo(1)
  await say('Told the publisher which grader it needs.', undefined, 600)
  for (let attempt = 1; ; attempt++) {
    goTo(2)
    await say(attempt === 1 ? 'Waiting in the queue for light work.' : `Back in the queue. Try ${attempt} of ${TRIES}.`, undefined, 700)
    goTo(3)
    await say('A free runner took it.')
    if (!siteDown()) break
    await say('Could not download the project: the website does not answer.', 'bad', 700)
    if (attempt === TRIES) {
      goTo(4)
      now.outcome = 'human'
      return say('Four tries failed. Released to a human reviewer, and the team is told.', 'bad', 0)
    }
    await say('Next try in an hour. (Two seconds here.)', undefined, 2000)
  }
  await say('Downloaded and unpacked the project.')
  await say('Found the project folder, however deep it was.')
  await say('Running the grader…', undefined, 300)
  const answer = await grade(code, signal)
  signal.throwIfAborted()
  if (answer === 'late') {
    await say('The grader did not finish in time, so there is no report.json.', 'bad', 800)
    goTo(4)
    now.outcome = 'human'
    return say('Trying again would end the same way. Released to a human reviewer.', 'bad', 0)
  }
  if (answer === 'blocked') {
    now.outcome = 'blocked'
    return say('This browser does not allow running typed code here.', 'bad', 0)
  }
  now.checks = answer
  const passed = answer.every((it) => it.passed)
  now.report = {
    is_passed: passed,
    rating: passed ? 5 : 0,
    checklist_keys: answer.filter((it) => it.passed).map((it) => it.key),
    message: passed ? 'Well done, everything works!' : 'Almost there. Look at the notes and send it again.',
  }
  await say('The grader wrote report.json.', 'good', 600)
  await say('Sent the answer to the website and cleaned up.', undefined, 400)
  goTo(4)
  now.outcome = passed ? 'passed' : 'returned'
  onProgress({ ...now })
}
