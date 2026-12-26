import type { SavedCommand } from '../../schema/saved'

export type PanelId = 'saved' | 'recent' | 'quick' | 'linked'

/**
 * A panel that is a lens over the one saved-commands list.
 *
 * A **view**, never a store. Saved, Recent and Quick all read the same array, so a
 * command can appear in more than one at once — which is right: these are lenses on a
 * collection, not folders it is filed into. Nothing is duplicated, nothing has to be
 * kept in step, and deleting a command removes it from all three by construction.
 */
export interface CommandPanel {
  id: PanelId
  title: string
  /** What it says when the view is empty. A panel is never a blank box. */
  empty: string
  select: (commands: readonly SavedCommand[]) => readonly SavedCommand[]
}

/** How many a Recent panel shows before it stops being "recent". */
const RECENT_LIMIT = 8

export const PANELS: readonly CommandPanel[] = [
  {
    id: 'saved',
    title: 'Saved commands',
    // Identity. The store already sorts newest-`updatedAt` first with an id tiebreak;
    // re-sorting here would be a second opinion on the same question.
    select: (commands) => commands,
    empty: 'Nothing saved yet. Build a command and keep it here.',
  },
  {
    id: 'recent',
    title: 'Recent',
    // The filter is load-bearing rather than decorative: a command that has never been
    // opened is not recent, and without it this panel would be Saved again in a
    // different order. `lastOpenedAt` is absent until a command is actually opened.
    select: (commands) =>
      commands
        .filter((command) => command.lastOpenedAt !== undefined)
        .toSorted((a, b) => (b.lastOpenedAt ?? '').localeCompare(a.lastOpenedAt ?? ''))
        .slice(0, RECENT_LIMIT),
    empty: 'Commands you open will show up here.',
  },
  {
    id: 'quick',
    title: 'Quick',
    select: (commands) => commands.filter((command) => command.pinned === true),
    empty: 'Pin a command to keep it here.',
  },
  {
    id: 'linked',
    title: 'Linked to Konnekt',
    // The lens over the one flag the shared file is filtered on (`SavedCommand.linked`),
    // so on the standalone build this panel is, by construction, the list Konnekt can
    // see. Saved commands stay here; only what is linked crosses over.
    select: (commands) => commands.filter((command) => command.linked === true),
    empty: 'Link a saved command and Konnekt can add it to its Commands tile.',
  },
]

/**
 * Saved commands in the order they were dragged into.
 *
 * `order` is a list of ids. A command it does not name is newer than the last drag,
 * so it goes first, in the order the store gave it (newest first). An id for a command
 * that no longer exists is skipped.
 */
export function arrange(
  commands: readonly SavedCommand[],
  order: readonly string[],
): readonly SavedCommand[] {
  if (order.length === 0) return commands
  const rank = new Map(order.map((id, i) => [id, i]))
  const fresh = commands.filter((command) => !rank.has(command.id))
  const placed = commands
    .filter((command) => rank.has(command.id))
    .toSorted((a, b) => rank.get(a.id)! - rank.get(b.id)!)
  return [...fresh, ...placed]
}
