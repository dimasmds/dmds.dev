import { LINKS } from '../data/profile'
import { ICON } from '../icons'
import { PAGES } from '../pages'

export type PageProps = { page: string; go: (page: string) => void }

/** For pages that also exist outside this room. */
export const RealPage = ({ of, name }: { of: keyof typeof LINKS; name: string }) => (
  <a className="real" href={LINKS[of]} target="_blank" rel="noreferrer">Open the real {name}{ICON.out}</a>
)

export const Next = ({ page, go, children }: PageProps & { children: string }) => (
  <button className="next" onClick={() => go(page)}><small>Next</small><strong>{PAGES[page].title}</strong><span>{children}</span></button>
)
