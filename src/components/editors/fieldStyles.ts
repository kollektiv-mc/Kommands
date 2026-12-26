/**
 * The one place the shared classes of fields and buttons are written down.
 *
 * Editors are small and numerous, so a shared string is the difference between one
 * place to change the field look and fifteen. Semantic utilities only: these paths
 * are covered by the `no literal hex or px in components` invariant.
 */

/** A text field: a dark well with no border, framed only while it has focus or is wrong. */
export const FIELD =
  'bg-canvas text-text-primary placeholder:text-text-muted min-h-8 px-2.5 py-1.5 font-mono text-xs ' +
  'outline-none focus-visible:ring-hairline aria-invalid:ring-invalid'

const PRESS =
  'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 px-3 text-base whitespace-nowrap ' +
  'transition-colors duration-fast motion-reduce:transition-none ' +
  'disabled:cursor-not-allowed disabled:opacity-40 '

/** The focus outline for anything that is not a text field, whose own frame is inside it. */
export const FOCUS = 'outline-none focus-visible:ring-focus'

/** An ordinary button: a lighter block, no border. */
export const BUTTON = `${FOCUS} ${PRESS}bg-hover text-text-primary enabled:hover:bg-active-surface`

/** The one main action of a surface. The accent is on this and on nothing beside it. */
export const PRIMARY = `${FOCUS} ${PRESS}bg-accent text-canvas font-semibold enabled:hover:brightness-110`

/** A button for the one thing that cannot be undone. */
export const DANGER = `${FOCUS} ${PRESS}bg-hover text-danger enabled:hover:bg-danger/10`

/** A button that stays pressed: grey when it is on, like every other chosen thing. */
export const TOGGLE =
  `${FOCUS} ${PRESS}bg-canvas text-text-secondary hover:text-text-primary ` +
  'aria-pressed:bg-active-surface aria-pressed:text-text-primary'

/** A caption: a count, a section name. */
export const LABEL = 'text-text-secondary text-xs'

/** A caption inside an editor: `amount` beside a modifier's amount. */
export const SUB_LABEL = 'text-text-secondary text-xs'

/**
 * An argument's name in the form. Read first in every row, so it is the primary text. A
 * title, so it is not selected as text and keeps the ordinary pointer.
 */
export const ARG_LABEL = 'text-text-primary text-base font-semibold cursor-default select-none'

/**
 * What an argument is for. `text-secondary` rather than muted: help is read, and the
 * muted step sits near 3:1 on a panel, which is for marks rather than sentences.
 */
export const HELP = 'text-text-secondary text-xs leading-snug'

export const WARNING = 'text-warning text-xs leading-snug'
