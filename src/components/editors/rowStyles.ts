import { FOCUS } from './fieldStyles'

/**
 * Classes for the repeating rows the deep editors are built from.
 *
 * The same reason fieldStyles.ts exists: four editors lay out add/remove rows the
 * same way, and a shared string is the difference between one place to change that
 * and four. Semantic utilities only — these paths are covered by the
 * `no literal hex or px in components` invariant.
 */
export const ROW = 'flex flex-wrap items-end gap-2'

// No wrap: "+ enchantment" broken over two lines read as two controls, and the tile it
// sits in is widened to fit it instead (`columnWidths` in lib/tileLayout.ts).
export const ROW_ADD =
  `${FOCUS} ` +
  'bg-hover text-text-primary hover:bg-active-surface self-start px-3 py-1.5 text-base whitespace-nowrap ' +
  'transition-colors duration-fast motion-reduce:transition-none'

export const ROW_REMOVE =
  `${FOCUS} ` +
  'text-text-muted hover:text-danger px-1.5 py-0.5 text-base whitespace-nowrap ' +
  'transition-colors duration-fast motion-reduce:transition-none'

/** A removable block of fields, set off from the ones around it by its own surface. */
export const ROW_GROUP = 'bg-surface flex flex-col gap-2 p-2.5'
