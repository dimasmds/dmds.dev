import type { Who } from './table'

/** Drawn on a square of 24. The first path is filled, the second one is lines. */
const FACES: Record<Who, { name: string; back: string; ink: string; fill: string; line?: string }> = {
  dimas: { name: 'Dimas', back: '#33506b', ink: '#fff', fill: 'M12 6.2a3.6 3.6 0 1 0 .01 0M5.2 19.4c.7-4 3.4-5.8 6.8-5.8s6.1 1.800 6.800 5.800z' },
  team: { name: 'The team', back: '#7a5ca8', ink: '#fff', fill: 'M8.300 8a2.500 2.500 0 1 0 .01 0M15.700 8a2.500 2.500 0 1 0 .01 0M3.600 18c.4-3 2.200-4.400 4.700-4.400 1.600 0 2.900.6 3.700 1.700.8-1.100 2.100-1.700 3.700-1.700 2.500 0 4.300 1.400 4.700 4.400z' },
  // A small robot with the wings of the messenger.
  hermes: { name: 'Hermes', back: '#e8a13a', ink: '#2a1a05', fill: 'M8.200 8.500h7.600a1.800 1.800 0 0 1 1.800 1.800v5.400a1.800 1.800 0 0 1-1.800 1.800H8.200a1.800 1.800 0 0 1-1.800-1.800v-5.400a1.800 1.800 0 0 1 1.800-1.800zM5.700 11.500 2 7.700l3.700.6zM18.300 11.500 22 7.700l-3.700.6zM11.500 5.500h1v3h-1z', line: 'M9.600 12.400v1M14.400 12.400v1' },
  you: { name: 'You', back: '#3d8a5f', ink: '#fff', fill: 'M12 6.200a3.600 3.600 0 1 0 .01 0M5.200 19.400c.7-4 3.400-5.800 6.800-5.800s6.100 1.800 6.800 5.800z' },
}
export const nameOf = (who: Who) => FACES[who].name

export function Face({ who }: { who: Who }) {
  const { name, back, ink, fill, line } = FACES[who]
  return (
    <svg className="face" viewBox="0 0 24 24" role="img" aria-label={name}>
      <circle cx="12" cy="12" r="12" fill={back} />
      <path d={fill} fill={ink} />
      {line && <path d={line} stroke={back} strokeWidth="1.9" strokeLinecap="round" />}
    </svg>
  )
}

/** The same on a canvas. */
export function drawFace(c: CanvasRenderingContext2D, who: Who, x: number, y: number, size: number) {
  const { back, ink, fill, line } = FACES[who]
  c.save()
  c.translate(x, y)
  c.scale(size / 24, size / 24)
  c.fillStyle = back
  c.beginPath()
  c.arc(12, 12, 12, 0, 7)
  c.fill()
  c.fillStyle = ink
  c.fill(new Path2D(fill))
  if (line) {
    c.strokeStyle = back
    c.lineWidth = 1.9
    c.stroke(new Path2D(line))
  }
  c.restore()
}
