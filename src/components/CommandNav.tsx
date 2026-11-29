import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import type { CommandIndex, CommandIndexEntry } from '../data/loadGenerated'
import { requiredRange } from '../data/versions'
import { usePinnedGeneratorsStore } from '../stores/usePinnedGeneratorsStore'
import { useVersionStore } from '../stores/useVersionStore'
import { FIELD, FOCUS, LABEL } from './editors/fieldStyles'
import { IconButton } from './ui/IconButton'
import { Icon } from './ui/Icon'

/**
 * The dialect groups, in the order they are drawn: WorldEdit first, because its handful
 * of commands would otherwise sit below eighty vanilla ones, a scroll away from anyone
 * opening the list for them.
 *
 * Grouping by dialect rather than alphabetically across everything, because the
 * distinction is load-bearing rather than cosmetic: `embeddableIn` already filters by
 * it, since `/execute … run` hands its tail to the vanilla command dispatcher and a
 * WorldEdit command offered there produces something that reads fine and cannot run.
 * A list that mixed them would be the one place in the app implying otherwise.
 *
 * Labels rather than the raw dialect keys, and held here rather than in the schema:
 * "WorldEdit" is presentation, and `dialect` is data.
 */
const GROUPS: readonly { dialect: CommandIndexEntry['dialect']; label: string }[] = [
  { dialect: 'worldedit', label: 'WorldEdit' },
  { dialect: 'vanilla', label: 'Vanilla' },
]

/** A command as the list draws it. */
type Row = CommandIndexEntry & { id: string }

/** Whether a definition matches a typed filter, by label or by any alias. */
function matches(definition: Row, needle: string): boolean {
  if (needle === '') return true
  const lowered = needle.toLowerCase()
  if (definition.label.toLowerCase().includes(lowered)) return true
  // Aliases are how a good half of these are actually known — someone looking for the
  // teleport command types `tp`, and a filter that only read labels would tell them it
  // does not exist.
  return (definition.aliases ?? []).some((alias) => alias.toLowerCase().includes(lowered))
}

/**
 * Every command generator the build offers, as a filterable list.
 *
 * Every version's commands, whichever version is active. A command the active version
 * lacks stays in the list, greyed, with the versions that have it beside it: switching
 * version never makes a command vanish from under someone looking for it.
 *
 * Read from the generated command index, never from a hand-authored array. The page this
 * replaced held exactly such an array — eight entries, all of them tagged "Coming
 * soon" while eighty real definitions were already routable — which is the failure
 * mode a list of claims about the catalogue has and a list *of* the catalogue does not.
 *
 * A row is a `<Link>` rather than a button with a handler, so the browser's own
 * affordances work: middle-click, open in a new tab, and the address bar all keep
 * meaning something.
 *
 * It is also **where a generator gets pinned**, and that is not an arbitrary place to
 * put the control. Pinning stores the command's label beside its id, because the
 * dashboard must never load the catalogue to resolve one (`routes/index.tsx` and
 * `storage/preferences.ts` § PinnedGenerator both say why). Here the command index is
 * already in hand — this component is rendering from it — so the snapshot costs
 * nothing and is taken from the authoritative copy rather than from a guess.
 */
export function CommandNav({
  commands,
  activeId,
  focusFilter = false,
  fill = false,
  onPick,
}: {
  commands: CommandIndex
  /** The command on screen, if any. Absent on the picker's own index route. */
  activeId?: string
  /** Focus the filter on mount, for the switcher that opens to type into. */
  focusFilter?: boolean
  /** Take the width it is given, for the list that is the whole sheet, rather than a menu's. */
  fill?: boolean
  /** Called when a command is chosen, so a switcher can close behind it. */
  onPick?: () => void
}) {
  const [filter, setFilter] = useState('')
  const search = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (focusFilter) search.current?.focus()
  }, [focusFilter])

  // `/` jumps to the filter, the way it does on most sites with a search box. Not while
  // anything that takes text has focus, where `/` is a character someone is typing (a
  // command path, a selector), and not when something else already handled the key.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.defaultPrevented || event.metaKey || event.ctrlKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      event.preventDefault()
      search.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  const all = useMemo(
    () =>
      Object.entries(commands)
        .map(([id, entry]): Row => ({ ...entry, id }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [commands],
  )
  const version = useVersionStore((s) => s.active.id)

  const pinned = usePinnedGeneratorsStore((s) => s.pinned)
  const hydratePins = usePinnedGeneratorsStore((s) => s.hydrate)
  const togglePin = usePinnedGeneratorsStore((s) => s.toggle)

  // The editor is reachable by URL without the dashboard ever having mounted, so the
  // pins cannot be assumed hydrated by the time this renders. `hydrate` is idempotent
  // — only the first call does work — which is what makes calling it from both places
  // a guarantee rather than a double read.
  useEffect(() => {
    hydratePins()
  }, [hydratePins])

  const pinnedIds = useMemo(() => new Set(pinned.map((entry) => entry.id)), [pinned])

  const groups = useMemo(
    () =>
      GROUPS.map((group) => ({
        ...group,
        commands: all.filter((c) => c.dialect === group.dialect && matches(c, filter)),
      })).filter((group) => group.commands.length > 0),
    [all, filter],
  )

  return (
    <nav
      aria-label="Commands"
      className={`flex max-h-96 min-h-0 flex-col ${fill ? 'w-full' : 'w-72'}`}
    >
      <div className="flex flex-col gap-1.5 p-3">
        <label className={LABEL} htmlFor="command-filter">
          {`${all.length} commands`}
        </label>
        <div className="relative">
          <input
            ref={search}
            id="command-filter"
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Find a command"
            aria-keyshortcuts="/"
            className={`${FIELD} w-full pr-8 font-sans`}
          />
          <kbd
            aria-hidden="true"
            className="border-hairline border-border-hover text-text-faint text-1xs pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-sm px-1 font-mono"
          >
            /
          </kbd>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {groups.length === 0 && (
          <p className="text-text-muted px-2 py-3 text-xs">{`nothing matches ${filter}`}</p>
        )}
        {groups.map((group) => (
          <section key={group.dialect}>
            {/*
              Opaque, because it stays put while rows scroll under it: the same
              canvas-plus-surface composition the overlay panel is painted with, so the
              header is the panel's colour rather than a stripe of its own.
            */}
            <h2 className="bg-canvas text-text-muted text-1xs sticky top-0 z-1 flex justify-between bg-[linear-gradient(var(--bg-surface),var(--bg-surface))] px-2 pt-3 pb-1.5 font-semibold tracking-wider uppercase">
              {group.label}
              <span aria-hidden="true" className="font-normal tracking-normal tabular-nums">
                {group.commands.length}
              </span>
            </h2>
            <ul className="flex flex-col gap-px">
              {group.commands.map((command) => {
                const isPinned = pinnedIds.has(command.id)
                const available = command.versions.includes(version)
                return (
                  <li
                    key={command.id}
                    className={
                      'group duration-fast ease-standard flex items-center rounded-md pr-1 transition-colors motion-reduce:transition-none ' +
                      (command.id === activeId ? 'bg-accent/13' : 'hover:bg-hover')
                    }
                  >
                    <Link
                      to="/c/$commandId"
                      params={{ commandId: command.id }}
                      aria-current={command.id === activeId ? 'page' : undefined}
                      onClick={onPick}
                      className={
                        `${FOCUS} min-w-0 flex-1 truncate rounded-md px-2 py-1.5 font-mono text-xs ` +
                        (command.id === activeId
                          ? 'text-accent'
                          : available
                            ? 'text-text-secondary group-hover:text-text-primary'
                            : 'text-text-faint')
                      }
                    >
                      {command.label}
                    </Link>
                    {!available && (
                      <span
                        title={`Needs Minecraft ${requiredRange(command.versions)}`}
                        className="text-text-faint text-1xs shrink-0 px-1.5 font-mono whitespace-nowrap"
                      >
                        {requiredRange(command.versions)}
                      </span>
                    )}
                    {/*
                      Revealed on hover, and kept visible once it is on. Eighty rows
                      each showing a pin would make the list read as a settings screen;
                      a pin that vanished when the pointer left would make the state
                      unreadable. `focus-within` on the row is what keeps it reachable
                      by keyboard, since a control that only appears on hover is one
                      that only exists for a mouse.
                    */}
                    <IconButton
                      onClick={() => togglePin({ id: command.id, label: command.label })}
                      title={`${isPinned ? 'Unpin' : 'Pin'} ${command.label}`}
                      aria-pressed={isPinned}
                      className={
                        isPinned
                          ? ''
                          : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'
                      }
                    >
                      <Icon
                        name="pin"
                        size="sm"
                        filled={isPinned}
                        className={isPinned ? 'text-accent' : ''}
                      />
                    </IconButton>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </nav>
  )
}
