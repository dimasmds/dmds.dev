import { useEffect, useRef } from 'react'
import logo from './receipt-logo.png'

/** What the little printer made of it: at first a logo with every row in the wrong place, then none, then ours. */
export function Receipt({ attempt, onGone }: { attempt: number; onGone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const gone = useRef(onGone)
  gone.current = onGone
  useEffect(() => {
    const timer = setTimeout(() => gone.current(), attempt === 3 ? 7000 : 3300)
    return () => clearTimeout(timer)
  }, [attempt])
  useEffect(() => {
    if (attempt === 2) return
    let stopped = false
    const image = new Image()
    image.src = logo
    void image.decode().then(() => {
      const c = canvas.current?.getContext('2d')
      if (!c || stopped) return
      const [w, h] = [(c.canvas.width = image.width), (c.canvas.height = image.height)]
      c.drawImage(image, 0, 0)
      if (attempt === 3) return
      // The real mistake: the header of the picture counted pixels where the printer wanted bytes.
      const good = c.getImageData(0, 0, w, h)
      const bad = c.createImageData(w, h)
      const [from, to] = [new Uint32Array(good.data.buffer), new Uint32Array(bad.data.buffer)]
      const row = w + 29
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) to[y * w + x] = from[(Math.floor(y / 2) * row * 2 + x * 3) % from.length]
      c.putImageData(bad, 0, 0)
    }, () => {})
    return () => {
      stopped = true
    }
  }, [attempt])
  return (
    <button className="receipt" data-attempt={attempt} onClick={onGone} aria-label={['The logo came out as noise', 'The logo did not come out at all', 'The receipt, with the logo'][attempt - 1]}>
      <span className="paper">
        {attempt === 2 ? <span className="blank" /> : <canvas ref={canvas} />}
        <b>KOPI KETUK</b>
        <span className="sum"><i>1 x coffee</i><i>on the house</i></span>
        <span className="sum"><i>1 x logo</i><i>{['???', 'missing', 'finally'][attempt - 1]}</i></span>
        <span className="rule" />
        <small>{attempt === 3 ? 'terima kasih!' : `test print ${attempt}`}</small>
      </span>
    </button>
  )
}
