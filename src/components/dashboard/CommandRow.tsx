import type { SavedCommand } from '../../schema/saved'
import { copyNote, useCopy } from './useCopy'

/**
 * A saved command as one row of Recent, Quick or Linked: its name over one line of the
 * command, both fading out at the right. A click copies it.
 *
 * Height is fixed (`ROW_HEIGHT`) because the panel shows as many rows as fit.
 */
export function CommandRow({ saved }: { saved: SavedCommand }) {
  const [copied, copy] = useCopy()
  const said = copyNote(copied)
  return (
    <li className="hover:bg-hover duration-fast relative flex h-13 flex-col justify-center px-3 transition-colors select-none motion-reduce:transition-none">
      <button
        type="button"
        onClick={() => copy(saved.preview)}
        aria-label={`Copy ${saved.name}`}
        className="focus-visible:ring-hairline absolute inset-0 cursor-copy outline-none"
      />
      <span className="text-text-primary fade-end pointer-events-none relative overflow-hidden font-medium whitespace-nowrap">
        {saved.name}
      </span>
      <span
        className={`fade-end pointer-events-none relative overflow-hidden text-xs whitespace-nowrap ${said ? 'text-text-primary' : 'text-text-secondary font-mono'}`}
      >
        {said ?? saved.preview}
      </span>
    </li>
  )
}

/** A row's height in px, h-13 above. */
export const ROW_HEIGHT = 52
