import { useState } from 'react'
import type { SavedCommand, StructureState } from '../../schema/saved'
import { structureStateFromIndex } from '../../schema/saved'
import { fit, paginate } from '../../lib/paging'
import { useElementSize } from '../../lib/useElementSize'
import { SavedCommandTile } from '../SavedCommandTile'
import { tileNote } from './notes'
import { BUTTON, FIELD } from '../editors/fieldStyles'
import { PanelTitle } from './DashboardPanel'
import { Pager } from './Pager'
import { SavedBrowser } from './SavedBrowser'

/** A tile's least width and height, with three lines of its command, and the grid gap, in px. */
const TILE_WIDTH = 280
const TILE_HEIGHT = 140
const GAP = 6
/** Never more than four rows, however tall the window. */
const MAX_ROWS = 4

export interface SavedActions {
  onEdit: (saved: SavedCommand, element: HTMLElement) => void
  onRemove: (saved: SavedCommand) => void
  onPin: (saved: SavedCommand) => void
  onLink: (saved: SavedCommand) => void
  onReorder: (shown: readonly string[], from: string, to: string) => void
  onGroup: (id: string, group: string | undefined) => void
  onTags: (id: string, tags: readonly string[]) => void
  onAddGroup: (name: string) => void
}

/**
 * Saved commands: a bar with the search, a grid of tiles that pages to fit, and the
 * browser that slides up over it. Typing in the search opens the browser on what it finds.
 *
 * As many columns as fit at `TILE_WIDTH`, and up to four rows of `TILE_HEIGHT`. A
 * shorter window shows fewer rows rather than clipping a tile.
 */
export function SavedPanel({
  commands,
  empty,
  groups,
  fingerprints,
  linkable,
  collapsed,
  onToggle,
  actions,
}: {
  /** Already in the order they were dragged into. */
  commands: readonly SavedCommand[]
  /** What it says when nothing is saved. */
  empty: string
  groups: readonly string[]
  /** Each version's fingerprint index, by version id, or null while they load. */
  fingerprints: Readonly<Record<string, Readonly<Record<string, string>>>> | null
  linkable: boolean
  collapsed: boolean
  onToggle: () => void
  actions: SavedActions
}) {
  const [measure, size] = useElementSize<HTMLDivElement>()
  const [page, setPage] = useState(0)
  const [browsing, setBrowsing] = useState(false)
  const [query, setQuery] = useState('')
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)

  const cols = size ? fit(size.width, TILE_WIDTH, GAP) : 3
  const rows = size ? Math.min(MAX_ROWS, fit(size.height, TILE_HEIGHT, GAP)) : MAX_ROWS
  const shown = paginate(commands, cols * rows, page)
  const ids = commands.map((c) => c.id)

  const closeBrowser = () => {
    setQuery('')
    setBrowsing(false)
  }

  const structure = (saved: SavedCommand): StructureState | undefined => {
    const index = fingerprints?.[saved.version]
    return index ? structureStateFromIndex(saved, index) : undefined
  }
  const warningFor = (saved: SavedCommand) => tileNote(saved, structure(saved))

  return (
    <section
      className={`flex min-w-0 flex-col gap-1.5 ${collapsed ? 'shrink-0' : 'min-h-120 flex-1 lg:min-h-0'}`}
    >
      <div className="bg-surface flex min-h-11.5 shrink-0 flex-wrap items-center gap-x-4 gap-y-2 px-3 py-1.75">
        <PanelTitle
          title="Saved commands"
          count={commands.length}
          collapsed={collapsed}
          onToggle={onToggle}
        />
        {!collapsed && commands.length > 0 && (
          <>
            <input
              type="search"
              aria-label="Search saved commands"
              placeholder="Search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                if (e.target.value !== '') setBrowsing(true)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') closeBrowser()
              }}
              className={`${FIELD} w-65 min-w-0 shrink font-sans! text-base! max-sm:order-2 max-sm:w-40 max-sm:grow`}
            />
            <span className="flex-1" />
            {!browsing && (
              <span className="max-sm:order-2">
                <Pager page={shown.page} pages={shown.pages} onPage={setPage} />
              </span>
            )}
            <button
              type="button"
              aria-expanded={browsing}
              onClick={() => (browsing ? closeBrowser() : setBrowsing(true))}
              className={BUTTON}
            >
              {browsing ? 'Done' : 'Browse'}
            </button>
          </>
        )}
      </div>
      {!collapsed && (
        <div ref={measure} className="relative min-h-0 flex-1 overflow-hidden">
          {commands.length === 0 ? (
            <p className="text-text-muted bg-surface h-full p-3">{empty}</p>
          ) : (
            <ul
              // Under the browser while it is open, which covers it.
              inert={browsing}
              // eslint-disable-next-line no-restricted-syntax -- columns and rows are measured at runtime, which no static class can carry
              style={{
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
              }}
              className="grid h-full gap-1.5"
            >
              {shown.items.map((saved) => (
                <SavedCommandTile
                  key={saved.id}
                  saved={saved}
                  note={warningFor(saved)}
                  linkable={linkable}
                  onEdit={(element) => actions.onEdit(saved, element)}
                  onRemove={() => actions.onRemove(saved)}
                  onPin={() => actions.onPin(saved)}
                  onLink={() => actions.onLink(saved)}
                  drag={{
                    dragging: dragging === saved.id,
                    target: over === saved.id && dragging !== saved.id,
                    onDragStart: () => setDragging(saved.id),
                    onDragOver: () => setOver(saved.id),
                    onDrop: () => {
                      if (dragging && dragging !== saved.id) {
                        actions.onReorder(ids, dragging, saved.id)
                      }
                      setDragging(null)
                      setOver(null)
                    },
                    onDragEnd: () => {
                      setDragging(null)
                      setOver(null)
                    },
                  }}
                />
              ))}
            </ul>
          )}
          <SavedBrowser
            open={browsing}
            commands={commands}
            groups={groups}
            query={query}
            warningFor={warningFor}
            onGroup={actions.onGroup}
            onTags={actions.onTags}
            onAddGroup={actions.onAddGroup}
            onEdit={actions.onEdit}
          />
        </div>
      )}
    </section>
  )
}
