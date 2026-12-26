const MOD =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl'

/** What the view's mouse and the editor's keys do, as `[keys, what]`. */
const HINTS: readonly (readonly [string, string])[] = [
  ['Left drag', 'orbit'],
  ['Right drag', 'zoom'],
  ['Middle drag', 'pan'],
  ['Click', 'select, again for the one behind'],
  ['Enter', 'edit'],
  ['Esc', 'view'],
  ['W E R', 'move, rotate, scale'],
  ['Middle drag', 'a number: ↕ step, ↔ value'],
  ['F', 'focus'],
  ['S', 'isolate'],
  ['Right click', 'menu'],
  [`${MOD} D`, 'duplicate'],
  [`${MOD} Z`, 'undo'],
  ['Del', 'remove'],
]

/**
 * The editor's keys and mouse, shown while Alt is held: the app has no help text, so
 * this is where they are written down. Gone on release, or when the window loses focus
 * with Alt still down.
 */
export function KeyHints() {
  return (
    <ul
      aria-label="Keys"
      className="bg-overlay text-text-secondary flex flex-wrap gap-x-3 gap-y-1 px-2 py-1 text-xs"
    >
      {HINTS.map(([keys, what]) => (
        <li key={`${keys} ${what}`} className="whitespace-nowrap">
          <kbd className="bg-hover text-text-primary text-1xs mr-1 px-1 font-mono">{keys}</kbd>
          {what}
        </li>
      ))}
    </ul>
  )
}
