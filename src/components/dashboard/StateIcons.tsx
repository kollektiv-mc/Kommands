import type { IconName } from '../../lib/icons'
import { Icon } from '../ui/Icon'

/**
 * The small marks after a command's name: pinned, linked, and a warning when it will not
 * reopen as saved.
 */
export function StateIcons({
  linked,
  pinned,
  warning,
}: {
  linked: boolean
  pinned: boolean
  /** Why the command will not reopen as saved, or null when it will. */
  warning: string | null
}) {
  if (!linked && !pinned && !warning) return null
  return (
    <span className="text-text-muted flex shrink-0 items-center gap-1.5">
      {warning && (
        <span title={warning} className="text-warning">
          <Icon name="warning" size="sm" />
          <span className="sr-only">{warning}</span>
        </span>
      )}
      {pinned && <Mark name="pin" label="Pinned" />}
      {linked && <Mark name="link" label="Linked" />}
    </span>
  )
}

function Mark({ name, label }: { name: IconName; label: string }) {
  return (
    <span title={label}>
      <Icon name={name} size="xs" />
      <span className="sr-only">{label}</span>
    </span>
  )
}
