/**
 * The shape editor's class strings, written down once.
 *
 * Semantic utilities over the token layer only, like `editors/fieldStyles.ts`: these
 * paths are covered by the `no literal hex or px in components` invariant.
 */

/** One of the three tiles, and the command bar. Solid: the 3D view runs on underneath. */
export const PANEL = 'bg-surface-solid flex min-h-0 flex-col overflow-hidden'

export const PANEL_HEAD = 'flex shrink-0 items-center gap-2 px-3 pt-3 pb-2 text-sm font-semibold'

/** A section's name. */
export const SECTION = 'text-text-secondary text-xs font-semibold'

/** A button in a toolbar or an action row. */
export const BUTTON =
  'bg-hover text-text-primary enabled:hover:bg-active-surface ' +
  'inline-flex h-7.5 items-center justify-center gap-1.5 px-2.5 text-xs whitespace-nowrap ' +
  'disabled:cursor-default disabled:opacity-40'

/** A strip of mutually exclusive buttons over the view, the pressed one lighter. */
export const SEG = 'bg-overlay inline-flex gap-0.5 p-0.5'
export const SEG_BUTTON =
  'text-text-secondary hover:text-text-primary aria-pressed:bg-active-surface aria-pressed:text-text-primary ' +
  'inline-flex h-6.5 items-center gap-1.5 px-2 text-xs'

/** A number or text field in the inspector. */
export const NUM = 'bg-canvas has-focus-visible:ring-hairline flex h-7 min-w-0 items-center'

/** The colour each op is drawn in: Add the accent, Cut danger, Overlap warning. */
export const OP_TONE = {
  add: 'bg-accent/15 text-accent',
  cut: 'bg-danger/15 text-danger',
  overlap: 'bg-warning/15 text-warning',
} as const

export const OP_GLYPH = { add: '+', cut: '−', overlap: '∩' } as const
export const OP_LABEL = { add: 'Add', cut: 'Cut', overlap: 'Overlap' } as const
