import { Link } from '@tanstack/react-router'
import type { PinnedGenerator } from '../storage/preferences'
import { IconButton } from './ui/IconButton'
import { Icon } from './ui/Icon'
import { originOf, useUiStore } from '../stores/useUiStore'

/**
 * One pinned generator: a link to start a fresh command with it.
 *
 * The link is stretched over the whole block so middle-click and open-in-new-tab work
 * anywhere on it. The label is snapshotted at pin time and never resolved from the
 * catalogue, which the dashboard does not load. Unpinning shows on hover, on focus, and
 * always where there is no hover.
 */
export function PinnedGeneratorTile({
  generator,
  onUnpin,
}: {
  generator: PinnedGenerator
  onUnpin: () => void
}) {
  const openFrom = useUiStore((s) => s.openFrom)
  return (
    <li
      data-origin={generator.id}
      className="group bg-surface hover:bg-hover duration-fast relative flex h-11.5 min-w-0 items-center gap-1 pr-2 pl-3 transition-colors motion-reduce:transition-none"
    >
      <Link
        to="/c/$commandId"
        params={{ commandId: generator.id }}
        aria-label={generator.label}
        // The block the editor grows out of, captured at the click.
        onClick={(event) => openFrom(generator.id, originOf(event.currentTarget.parentElement))}
        className="focus-visible:ring-hairline absolute inset-0 outline-none"
      />
      <span className="text-text-primary fade-end pointer-events-none relative min-w-0 flex-1 overflow-hidden font-mono text-xs whitespace-nowrap">
        {generator.label}
      </span>
      <IconButton
        onClick={onUnpin}
        title={`Unpin ${generator.label}`}
        className="relative opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
      >
        <Icon name="close" size="xs" />
      </IconButton>
    </li>
  )
}
