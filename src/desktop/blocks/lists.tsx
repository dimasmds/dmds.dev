/** Each line of a block is a row, with | between its parts. */
export const rowsOf = (text: string) => text.split('\n').filter((line) => line.trim()).map((line) => line.split('|').map((part) => part.trim()))
type Props = { text: string }

export const Figures = ({ text }: Props) => (
  <dl className="figures">{rowsOf(text).map(([number, what]) => <div key={what}><dt>{what}</dt><dd>{number}</dd></div>)}</dl>
)

/** Parts of a hundred. The last one stands out. */
export const Bars = ({ text }: Props) => {
  const rows = rowsOf(text).map(([name, part]) => ({ name, part: Number(part) }))
  const most = Math.max(...rows.map(({ part }) => part))
  return <ul className="bars">{rows.map(({ name, part }) => <li key={name}><span>{name}</span><i style={{ width: `${(76.5 * part) / most}%` }} /><b>{part}%</b></li>)}</ul>
}

export const Points = ({ text }: Props) => (
  <div className="points">{rowsOf(text).map(([title, about]) => <section key={title}><h3>{title}</h3><p>{about}</p></section>)}</div>
)

export const History = ({ text }: Props) => (
  <ol className="history">
    {rowsOf(text).map(([date, title, about]) => (
      <li key={date + title}><time dateTime={date}>{new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</time><div><h3>{title}</h3><p>{about}</p></div></li>
    ))}
  </ol>
)

/** A line with # starts a group. The number is that of the course at Dicoding. */
export const Courses = ({ text }: Props) => (
  <div className="paths">
    {text.split(/^# /m).filter(Boolean).map((group) => {
      const [name, ...lines] = group.split('\n')
      return (
        <section key={name}>
          <h2>{name}</h2>
          <ol>{rowsOf(lines.join('\n')).map(([id, title, students]) => <li key={id}><a href={`https://www.dicoding.com/academies/${id}`} target="_blank" rel="noreferrer">{title}</a><span>{students}</span></li>)}</ol>
        </section>
      )
    })}
  </div>
)
