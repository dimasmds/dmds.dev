import { calendar, CERTIFICATES, JOBS, REPOS, SCHOOLS } from '../data/profile'
import { type PageProps, RealPage } from './parts'

/** One square for each day, a column for each week, starting on Sunday. */
function Calendar() {
  const start = new Date(`${calendar.from}T12:00:00`).getDay()
  const days = [...calendar.levels]
  const weeks = Math.ceil((days.length + start) / 7)
  return (
    <div className="calendar">
      <svg viewBox={`0 0 ${weeks * 12} 84`} role="img" aria-label="Contributions on almost every day of the last year">
        {days.map((level, i) => <rect key={i} x={Math.floor((i + start) / 7) * 12} y={((i + start) % 7) * 12} width="10" height="10" rx="2" data-level={level} />)}
      </svg>
    </div>
  )
}

export const GitHubPage = ({ go }: PageProps) => (
  <article className="page">
    <h1>dimasmds on GitHub</h1>
    <p className="lead">Here since 2017, mostly in TypeScript and JavaScript, lately also PHP and Rust. Most of my work is in Dicoding’s private repositories; <button className="link" onClick={() => go('monolith')}>the monolith page</button> tells that part.</p>
    <RealPage of="github" name="GitHub page" />
    <h2>9,100+ contributions in the last year</h2>
    <Calendar />
    <p className="source">From my public profile, December 2026.</p>
    <h2>A few public projects</h2>
    <ul className="repos">
      {REPOS.map(({ name, about, language, stars }) => <li key={name}><a href={`https://github.com/dimasmds/${name}`} target="_blank" rel="noreferrer">{name}</a><p>{about}</p><small>{language}{stars > 0 && `, ${stars} stars`}</small></li>)}
    </ul>
  </article>
)

const Steps = ({ of }: { of: { years: string; role: string; at: string; text?: string }[] }) => (
  <ol className="history">
    {of.map(({ years, role, at, text }) => <li key={role + years}><span className="when">{years}</span><div><h3>{role}</h3><p>{at}{text && `. ${text}`}</p></div></li>)}
  </ol>
)

export const LinkedInPage = ({ go }: PageProps) => (
  <article className="page">
    <h1>How I got here</h1>
    <p className="lead">From forest permits to managing engineers, with one constant since 2019: Dicoding. I was a student there before I worked there.</p>
    <RealPage of="linkedin" name="LinkedIn profile" />
    <h2>Work</h2>
    <Steps of={JOBS} />
    <h2>Education</h2>
    <Steps of={SCHOOLS} />
    <h2>Certificates</h2>
    <ul className="plain-list">{CERTIFICATES.map((it) => <li key={it}>{it}</li>)}</ul>
    <p>To get in touch, send me a message on LinkedIn. Or see <button className="link" onClick={() => go('work')}>what I’ve built</button> first.</p>
  </article>
)
