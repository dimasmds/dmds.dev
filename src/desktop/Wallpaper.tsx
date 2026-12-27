/** Tangkuban Perahu, the mountain like a boat turned over, seen from Bandung. */
export function Wallpaper({ light }: { light: boolean }) {
  const c = light
    ? { sky: ['#a9c4cf', '#e9ddc9'], far: ['#8ba4ad', '#b3c0bd'], mid: ['#5f7f7c', '#7d9a8c'], near: ['#3f5f52', '#577a5c'], front: '#2b4438', lights: '#ffffff00', sun: '#fff6e0' }
    : { sky: ['#0b0f14', '#3b3a45'], far: ['#1b222b', '#2c303a'], mid: ['#141a21', '#1d242b'], near: ['#0d1217', '#131a1f'], front: '#080b0e', lights: '#f0c58a', sun: '#d9dbdc' }
  const id = light ? 'l' : 'd'
  const fade = (name: string, [a, b]: string[]) => (
    <linearGradient id={`${name}-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
  )
  // The city at the foot of the mountain, always the same.
  const city = Array.from({ length: 90 }, (_, i) => {
    const wild = (n: number) => (Math.sin(i * n) * 43758.5) % 1
    const x = 800 + wild(12.9898) * 780
    return { x, y: 752 + Math.abs(wild(78.233)) * 62 + Math.abs(x - 800) * 0.02, r: 1 + Math.abs(wild(37.719)) * 1.3 }
  })
  return (
    <svg className="wallpaper" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>{fade('sky', c.sky)}{fade('far', c.far)}{fade('mid', c.mid)}{fade('near', c.near)}</defs>
      <rect width="1600" height="1000" fill={`url(#sky-${id})`} />
      <circle cx="1190" cy="250" r={light ? 58 : 34} fill={c.sun} opacity={light ? 0.9 : 0.8} />
      <path d="M0 700C150 660 260 610 380 545C440 512 500 470 560 455C700 440 900 446 1010 462C1080 474 1150 540 1250 590C1370 650 1480 672 1600 690V1000H0Z" fill={`url(#far-${id})`} />
      <path d="M0 742C160 712 300 700 470 716C640 732 760 700 930 690C1130 680 1340 722 1600 700V1000H0Z" fill={`url(#mid-${id})`} />
      {!light && city.map(({ x, y, r }, i) => <circle key={i} cx={x} cy={y} r={r} fill={c.lights} opacity={0.35 + (i % 5) * 0.13} />)}
      <path d="M0 850C200 780 380 800 560 838C760 880 940 850 1120 812C1300 776 1450 790 1600 830V1000H0Z" fill={`url(#near-${id})`} />
      <path d="M0 930C260 880 520 910 800 940C1080 968 1340 930 1600 900V1000H0Z" fill={c.front} />
    </svg>
  )
}
