import type { ReactNode } from 'react'

const draw = (d: string) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)
export const ICON: Record<string, ReactNode> = {
  apps: draw('M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z'),
  browser: draw('M12 3.5a8.5 8.5 0 1 0 .01 0M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17'),
  terminal: draw('M4 5h16v14H4zM7.5 9.5l3 2.5-3 2.5M12.5 15h4'),
  files: draw('M4 6h6l2 2.5h8V19H4z'),
  folder: draw('M4 6h6l2 2.5h8V19H4z'),
  page: draw('M6 3.5h8l4 4V20.5H6zM14 3.5v4h4M9 12h6M9 15.5h6'),
  settings: draw('M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8a2.2 2.2 0 1 0 .01 0M9 14.8a2.2 2.2 0 1 0 .01 0'),
  room: draw('M4 11.5 12 5l8 6.5M6 10v9h12v-9M10 19v-5h4v5'),
  leave: draw('M10 5H5v14h5M10 12h10M16.5 8.5 20 12l-3.5 3.5'),
  close: draw('M7 7l10 10M17 7 7 17'),
  larger: draw('M13.5 5H19v5.5M19 5l-6 6M10.5 19H5v-5.5M5 19l6-6'),
  smaller: draw('M19 10.5h-5.5V5M13.5 10.5 19 5M5 13.5h5.5V19M10.5 13.5 5 19'),
  back: draw('M14.5 6 8.5 12l6 6'),
  forward: draw('M9.5 6l6 6-6 6'),
  out: draw('M13 5h6v6M19 5l-8 8M10 6H5v13h13v-5'),
  play: draw('M8 5.5v13l10.5-6.5z'),
}
