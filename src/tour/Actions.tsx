export type Action = { name: string; run: () => void; pressed?: boolean; disabled?: boolean }

/** What can be done here, as buttons. */
export const Actions = ({ of }: { of: Action[] }) => of.length > 0 && (
  <div className="row">
    {/* By place, so that a button keeps the focus when its name changes. */}
    {of.map(({ name, run, pressed, disabled }, i) => <button key={i} aria-pressed={pressed} disabled={disabled} onClick={() => run()}>{name}</button>)}
  </div>
)
