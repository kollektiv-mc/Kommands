/**
 * Classes for the repeating rows the deep editors are built from.
 *
 * The same reason fieldStyles.ts exists: four editors lay out rows the same way, and a
 * shared string is the difference between one place to change that and four. The buttons
 * that add and remove them are `ui/RowButtons`. Semantic utilities only — these paths are covered by the
 * `no literal hex or px in components` invariant.
 */
export const ROW = 'flex flex-wrap items-end gap-2'

/** A removable block of fields, set off from the ones around it by its own surface. */
export const ROW_GROUP = 'bg-surface flex flex-col gap-2 p-2.5'
