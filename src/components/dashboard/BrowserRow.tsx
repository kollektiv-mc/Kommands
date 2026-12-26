import { useRef, useState, type DragEvent } from 'react'
import { cleanTag, type SavedCommand } from '../../schema/saved'
import { Icon } from '../ui/Icon'
import { IconButton } from '../ui/IconButton'
import { StateIcons } from './StateIcons'
import { copyNote, useCopy } from './useCopy'
import { savedOn } from './dates'

/**
 * One saved command in the browser, on one line: name and marks, the command fading at
 * the right, its tags, the save date, and on hover the tag and edit buttons.
 *
 * A click copies it, and a double click opens it in the editor. It drags onto a group heading to move there. The tag button opens a
 * small field; Enter or leaving the field adds the tag, Escape drops it.
 */
export function BrowserRow({
  saved,
  warning,
  dragging,
  onDragStart,
  onDragEnd,
  onTags,
  onEdit,
}: {
  saved: SavedCommand
  warning: string | null
  dragging: boolean
  onDragStart: () => void
  onDragEnd: () => void
  onTags: (tags: readonly string[]) => void
  /** Given the row's element, so the editor can grow out of it. */
  onEdit: (element: HTMLElement) => void
}) {
  const [copied, copy] = useCopy()
  const [draft, setDraft] = useState<string | null>(null)
  const row = useRef<HTMLLIElement>(null)
  const tags = saved.tags ?? []
  const said = copyNote(copied)

  const commit = () => {
    const tag = cleanTag(draft ?? '')
    setDraft(null)
    if (tag !== '' && !tags.includes(tag)) onTags([...tags, tag])
  }

  return (
    <li
      ref={row}
      draggable
      onDragStart={(e: DragEvent) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', saved.preview)
        onDragStart()
      }}
      onDragEnd={onDragEnd}
      className={`group hover:bg-hover relative flex h-9 items-center gap-3 pr-1.5 pl-3 select-none ${
        dragging ? 'opacity-40' : ''
      }`}
    >
      {/* Stretched over the row, as on a tile: the row is the copy target. */}
      <button
        type="button"
        onClick={(event) => {
          if (event.detail < 2) copy(saved.preview)
        }}
        onDoubleClick={() => row.current && onEdit(row.current)}
        aria-label={`Copy ${saved.name}`}
        className="focus-visible:ring-hairline absolute inset-0 cursor-copy outline-none"
      />
      <span className="pointer-events-none relative flex min-w-0 items-center gap-1.5 max-sm:flex-1 sm:w-42 sm:shrink-0">
        <span className="text-text-primary fade-end min-w-0 flex-1 overflow-hidden font-medium whitespace-nowrap">
          {saved.name}
        </span>
        <StateIcons
          linked={saved.linked === true}
          pinned={saved.pinned === true}
          warning={warning}
        />
      </span>
      <span className="text-text-secondary fade-end pointer-events-none relative min-w-0 flex-1 overflow-hidden font-mono text-xs whitespace-nowrap max-sm:hidden">
        {saved.preview}
      </span>
      <span className="relative flex min-w-0 items-center gap-1 overflow-hidden sm:shrink-0">
        {tags.map((tag) => (
          <span
            key={tag}
            className="bg-hover text-text-secondary flex h-5 items-center gap-0.5 pr-1 pl-1.5 text-xs"
          >
            {tag}
            <button
              type="button"
              onClick={() => onTags(tags.filter((t) => t !== tag))}
              aria-label={`Remove tag ${tag} from ${saved.name}`}
              className="hover:text-danger flex size-3 items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Icon name="close" size="xs" />
            </button>
          </span>
        ))}
        {draft !== null && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              commit()
            }}
          >
            <input
              aria-label="New tag"
              maxLength={20}
              ref={(el) => el?.focus()}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault()
                  e.stopPropagation()
                  setDraft(null)
                }
              }}
              className="bg-canvas text-text-primary focus-visible:ring-hairline h-6 w-22 px-1.5 text-xs outline-none"
            />
          </form>
        )}
      </span>
      <span
        className={`pointer-events-none relative w-24 shrink-0 truncate text-xs ${said ? 'text-text-primary' : 'text-text-muted'}`}
      >
        {said ?? savedOn(saved.updatedAt)}
      </span>
      <span className="text-text-muted pointer-events-none relative w-12 shrink-0 text-xs max-sm:hidden">
        <span className="sr-only">Minecraft </span>
        {saved.version}
      </span>
      <span className="relative flex shrink-0 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
        <IconButton title={`Tag ${saved.name}`} onClick={() => setDraft('')}>
          <Icon name="tag" size="xs" />
        </IconButton>
        <IconButton title={`Edit ${saved.name}`} onClick={() => row.current && onEdit(row.current)}>
          <Icon name="pencil" size="xs" />
        </IconButton>
      </span>
    </li>
  )
}
