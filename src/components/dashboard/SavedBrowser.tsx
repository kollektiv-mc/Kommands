import { useState } from 'react'
import type { SavedCommand } from '../../schema/saved'
import { Icon } from '../ui/Icon'
import { IconButton } from '../ui/IconButton'
import { Segmented } from '../ui/Segmented'
import { FOCUS, TOGGLE } from '../editors/fieldStyles'
import { BrowserRow } from './BrowserRow'
import { UNGROUPED, allTags, matches, sections, type BrowseMode } from './browse'

const MODES: readonly { value: BrowseMode; label: string }[] = [
  { value: 'group', label: 'Groups' },
  { value: 'generator', label: 'Generators' },
  { value: 'list', label: 'List' },
]

/**
 * Every saved command in compact rows, sliding up over the Saved commands body.
 *
 * What the bar's search finds, in a choice of grouping (by group, by generator, or none),
 * with tag chips that filter. The one surface on the dashboard that scrolls; group headings stick to its top.
 * A row dragged onto a group heading is filed there. Hidden from the keyboard and
 * assistive tech while closed, through `inert`.
 */
export function SavedBrowser({
  open,
  commands,
  groups,
  query,
  warningFor,
  onGroup,
  onTags,
  onAddGroup,
  onEdit,
}: {
  open: boolean
  commands: readonly SavedCommand[]
  /** Group names offered even when nothing is filed under them. */
  groups: readonly string[]
  /** What is typed in the bar's search. */
  query: string
  warningFor: (saved: SavedCommand) => string | null
  onGroup: (id: string, group: string | undefined) => void
  onTags: (id: string, tags: readonly string[]) => void
  onAddGroup: (name: string) => void
  onEdit: (saved: SavedCommand, element: HTMLElement) => void
}) {
  const [mode, setMode] = useState<BrowseMode>('group')
  const [picked, setPicked] = useState<readonly string[]>([])
  const [closed, setClosed] = useState<readonly string[]>([])
  const [dragging, setDragging] = useState<string | null>(null)
  const [dropOn, setDropOn] = useState<string | null>(null)
  const [naming, setNaming] = useState<string | null>(null)
  // Rendered from the first open until the slide down ends, so a closed browser keeps
  // nothing in the page for tests or tab order to find, and closing still slides.
  const [live, setLive] = useState(open)
  if (open && !live) setLive(true)

  const hits = commands.filter((c) => matches(c, query, picked))
  const filtering = query.trim() !== '' || picked.length > 0
  const shown = sections(hits, mode, groups, filtering)
  const tags = allTags(commands)

  const addGroup = () => {
    if (naming !== null) onAddGroup(naming)
    setNaming(null)
  }

  return (
    <section
      aria-label="Saved commands browser"
      inert={!open}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && !open) setLive(false)
      }}
      className={`bg-surface-solid duration-panel ease-standard absolute inset-0 z-10 flex flex-col transition-transform motion-reduce:transition-none ${
        open ? 'translate-y-0' : 'translate-y-[calc(100%+--spacing(4))]'
      }`}
    >
      {live && (
        <>
          <div className="flex shrink-0 flex-wrap items-center gap-2 p-3">
            <Segmented aria-label="Group by" value={mode} options={MODES} onChange={setMode} />
            {mode === 'group' &&
              (naming === null ? (
                <IconButton title="New group" onClick={() => setNaming('')}>
                  <Icon name="plus" />
                </IconButton>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    addGroup()
                  }}
                >
                  <input
                    aria-label="New group"
                    ref={(el) => el?.focus()}
                    maxLength={30}
                    value={naming}
                    onChange={(e) => setNaming(e.target.value)}
                    onBlur={addGroup}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.stopPropagation()
                        setNaming(null)
                      }
                    }}
                    className="bg-canvas text-text-primary focus-visible:ring-hairline h-8 w-32 px-2.5 outline-none"
                  />
                </form>
              ))}
            <span className="flex-1" />
            <span className="text-text-muted tabular-nums">{`${hits.length} of ${commands.length}`}</span>
          </div>

          {tags.length > 0 && (
            <fieldset className="m-0 flex min-w-0 shrink-0 flex-wrap gap-1.5 px-3 pb-3">
              <legend className="sr-only">Tags</legend>
              {tags.map((tag) => {
                const on = picked.includes(tag)
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setPicked(on ? picked.filter((t) => t !== tag) : [...picked, tag])
                    }
                    className={`${TOGGLE} h-6! px-2! text-xs!`}
                  >
                    {tag}
                  </button>
                )
              })}
            </fieldset>
          )}

          <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {shown.map((section) => {
              const key = `${mode}:${section.heading ?? ''}`
              const shut = closed.includes(key)
              const heading = section.heading
              const movable = mode === 'group' && heading !== null
              return [
                heading !== null && (
                  <li
                    key={`h:${key}`}
                    onDragOver={(e) => {
                      if (!movable || dragging === null) return
                      e.preventDefault()
                      setDropOn(key)
                    }}
                    onDragLeave={() => setDropOn((was) => (was === key ? null : was))}
                    onDrop={(e) => {
                      if (!movable || dragging === null) return
                      e.preventDefault()
                      onGroup(dragging, heading === UNGROUPED ? undefined : heading)
                      setDragging(null)
                      setDropOn(null)
                    }}
                    className={`bg-surface-solid sticky top-0 z-1 flex h-9 items-center gap-2 px-3 ${
                      dropOn === key ? 'ring-hairline' : ''
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={!shut}
                      onClick={() =>
                        setClosed(shut ? closed.filter((k) => k !== key) : [...closed, key])
                      }
                      className={`${FOCUS} text-text-primary flex min-h-6 items-center gap-2 font-semibold`}
                    >
                      <Icon
                        name="chevronDown"
                        size="sm"
                        className={`text-text-muted duration-fast transition-transform ${shut ? '-rotate-90' : ''}`}
                      />
                      {heading}
                    </button>
                    <span className="text-text-muted tabular-nums">{section.commands.length}</span>
                  </li>
                ),
                ...(shut
                  ? []
                  : section.commands.map((saved) => (
                      <BrowserRow
                        key={saved.id}
                        saved={saved}
                        warning={warningFor(saved)}
                        dragging={dragging === saved.id}
                        onDragStart={() => setDragging(saved.id)}
                        onDragEnd={() => {
                          setDragging(null)
                          setDropOn(null)
                        }}
                        onTags={(next) => onTags(saved.id, next)}
                        onEdit={(element) => onEdit(saved, element)}
                      />
                    ))),
              ]
            })}
            {hits.length === 0 && (
              <li className="text-text-muted p-3">No saved command matches.</li>
            )}
          </ul>
        </>
      )}
    </section>
  )
}
