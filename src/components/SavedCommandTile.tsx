import { useRef, useState, type DragEvent } from 'react'
import type { SavedCommand } from '../schema/saved'
import { IconButton } from './ui/IconButton'
import { Icon } from './ui/Icon'
import { copyNote, useCopy } from './dashboard/useCopy'
import { savedOn } from './dashboard/dates'
import { StateIcons } from './dashboard/StateIcons'

export interface TileDrag {
  /** This tile is the one being dragged. */
  dragging: boolean
  /** Another tile is being dragged over this one. */
  target: boolean
  onDragStart: () => void
  onDragOver: () => void
  onDrop: () => void
  onDragEnd: () => void
}

/**
 * One saved command on the dashboard.
 *
 * A click anywhere copies the command, which is what the tile is for: the product is a
 * string pasted somewhere else. Edit, or a double click, opens it in the generator,
 * growing out of this tile. Dragging moves it among the other tiles.
 *
 * The name is a real button so the copy is reachable by keyboard; the `<li>` handler is
 * the pointer's way to the same thing. The command text fades where the tile cuts it. The
 * version makes way for the tile's controls while the pointer or the keyboard is on it.
 */
export function SavedCommandTile({
  saved,
  note,
  linkable,
  onEdit,
  onRemove,
  onPin,
  onLink,
  drag,
}: {
  saved: SavedCommand
  /** From `tileNote` in `dashboard/notes.ts`. */
  note: string | null
  /** Whether this build can link into Konnekt at all. Only the desktop build can. */
  linkable: boolean
  /** Given the tile's own element, so the editor can grow out of it. */
  onEdit: (element: HTMLElement) => void
  onRemove: () => void
  onPin: () => void
  onLink: () => void
  drag: TileDrag
}) {
  const [copied, copy] = useCopy()
  const [cut, setCut] = useState(false)
  const tile = useRef<HTMLLIElement>(null)
  const said = copyNote(copied)
  const pinned = saved.pinned === true
  const linked = saved.linked === true

  // Measured rather than guessed from the text length, so the fade appears exactly
  // when there is more of it below the last line shown.
  const measure = (el: HTMLElement | null) => {
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setCut(el.scrollHeight > el.clientHeight + 1))
    observer.observe(el)
    return () => observer.disconnect()
  }

  const dragProps = {
    draggable: true,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', saved.preview)
      drag.onDragStart()
    },
    onDragOver: (e: DragEvent) => {
      e.preventDefault()
      drag.onDragOver()
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      drag.onDrop()
    },
    onDragEnd: drag.onDragEnd,
  }

  return (
    <li
      ref={tile}
      {...dragProps}
      data-origin={saved.id}
      className={
        'group duration-fast relative flex min-h-0 min-w-0 flex-col gap-2 overflow-hidden p-3 ' +
        'transition-colors select-none motion-reduce:transition-none ' +
        (drag.target ? 'bg-active-surface ' : 'bg-surface hover:bg-hover ') +
        (drag.dragging ? 'opacity-40' : '')
      }
    >
      {/* Stretched over the tile: the tile is the copy target, and a real button keeps
          it reachable by keyboard. Everything drawn above it lets the press through,
          except the controls. */}
      <button
        type="button"
        onClick={(event) => {
          // The second press of a double click opens it rather than copying again.
          if (event.detail < 2) copy(saved.preview)
        }}
        onDoubleClick={() => {
          if (tile.current) onEdit(tile.current)
        }}
        aria-label={`Copy ${saved.name}`}
        className="focus-visible:ring-hairline absolute inset-0 cursor-copy outline-none"
      />
      <div className="pointer-events-none relative flex items-center gap-2">
        <span className="text-text-primary fade-end min-w-0 flex-1 overflow-hidden text-sm font-semibold whitespace-nowrap">
          {saved.name}
        </span>
        <StateIcons linked={linked} pinned={pinned} warning={note} />
      </div>

      <code
        ref={measure}
        className={`text-text-secondary pointer-events-none relative min-h-0 flex-1 overflow-hidden font-mono text-xs leading-relaxed wrap-anywhere ${cut ? 'mask-b-from-50% mask-b-to-100%' : ''}`}
      >
        {saved.preview || 'Empty command'}
      </code>

      <div className="text-text-muted relative flex h-6 shrink-0 items-center text-xs">
        <span
          className={`pointer-events-none min-w-0 flex-1 truncate ${said ? 'text-text-primary' : ''}`}
        >
          {said ?? savedOn(saved.updatedAt)}
        </span>
        <span className="pointer-events-none group-focus-within:invisible group-hover:invisible pointer-coarse:hidden">
          <span className="sr-only">Minecraft </span>
          {saved.version}
        </span>
        <span className="absolute inset-y-0 -right-1 flex opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:static pointer-coarse:opacity-100">
          <IconButton tone="danger" onClick={onRemove} title={`Delete ${saved.name}`}>
            <Icon name="trash" size="sm" />
          </IconButton>
          <IconButton
            onClick={onLink}
            disabled={!linkable}
            aria-pressed={linked}
            title={
              !linkable
                ? `Link ${saved.name} into Konnekt: needs the desktop build`
                : linked
                  ? `Unlink ${saved.name} from Konnekt`
                  : `Link ${saved.name} into Konnekt`
            }
          >
            <Icon name="link" size="sm" />
          </IconButton>
          <IconButton
            onClick={onPin}
            aria-pressed={pinned}
            title={pinned ? `Unpin ${saved.name}` : `Pin ${saved.name}`}
          >
            <Icon name="pin" size="sm" filled={pinned} />
          </IconButton>
          <IconButton
            onClick={() => {
              if (tile.current) onEdit(tile.current)
            }}
            title={`Edit ${saved.name}`}
          >
            <Icon name="pencil" size="sm" />
          </IconButton>
        </span>
      </div>
    </li>
  )
}
