import { useEffect, useState } from 'react'
import { talks } from '../data/profile'
import { ICON } from '../icons'

export function TalksPage() {
  const [playing, setPlaying] = useState<string | null>(null)
  const [blocked, setBlocked] = useState(false) // where the site may not show YouTube
  useEffect(() => {
    const refused = (e: SecurityPolicyViolationEvent) => e.effectiveDirective === 'frame-src' && setBlocked(true)
    document.addEventListener('securitypolicyviolation', refused)
    return () => document.removeEventListener('securitypolicyviolation', refused)
  }, [])
  const onYouTube = (video: string) => `https://www.youtube.com/watch?v=${video}`
  return (
    <article className="page">
      <h1>Talks and live classes</h1>
      <p className="lead">Mostly in Indonesian, about JavaScript, Node.js, React, AWS and Rust.{blocked && ' Videos can’t play inside this page, so they open on YouTube.'}</p>
      <ul className="talks">
        {[...talks].reverse().map(({ title, video }) => (
          <li key={video}>
            {blocked ? <a href={onYouTube(video)} target="_blank" rel="noreferrer">{ICON.play}<span>{title}</span></a> : playing === video ? (
              <>
                <iframe src={`https://www.youtube-nocookie.com/embed/${video}?autoplay=1`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
                <p><strong>{title}</strong> <a href={onYouTube(video)} target="_blank" rel="noreferrer">Open on YouTube</a></p>
              </>
            ) : <button onClick={() => setPlaying(video)}>{ICON.play}<span>{title}</span></button>}
          </li>
        ))}
      </ul>
    </article>
  )
}
