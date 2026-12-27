import type { Look, System } from './system'

const LOOKS: [Look, string][] = [['auto', 'Like the room'], ['dark', 'Dark'], ['light', 'Light']]

export function Settings({ look, onLook, system }: { look: Look; onLook: (look: Look) => void; system: System }) {
  return (
    <div className="settings">
      <h2>Appearance</h2>
      <div className="choices" role="group" aria-label="Appearance">
        {LOOKS.map(([id, name]) => <button key={id} aria-pressed={id === look} onClick={() => onLook(id)}>{name}</button>)}
      </div>
      <p>“Like the room” is dark at night and light by day.</p>
      <h2>The room behind you</h2>
      <div className="choices">
        <button onClick={() => system.room('day')}>Another time of day</button>
        <button onClick={() => system.room('lamp')}>Desk lamp</button>
        <button onClick={() => system.room('rain')}>Rain</button>
      </div>
      <h2>About this computer</h2>
      <dl>
        <dt>Model</dt><dd>ThinkPad E14, the laptop below this monitor</dd>
        <dt>System</dt><dd>Omarchy Linux, rebuilt for this room</dd>
        <dt>Screensaver</dt><dd>Omarchy’s own, playing on the laptop</dd>
        <dt>Theme</dt><dd>Solitude</dd>
        <dt>Wallpaper</dt><dd>Tangkuban Perahu, near Bandung</dd>
      </dl>
    </div>
  )
}
