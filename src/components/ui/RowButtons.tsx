import { BUTTON } from '../editors/fieldStyles'
import { Icon } from './Icon'
import { IconButton } from './IconButton'

/** Adds a row to a repeating part of an editor. */
export function AddButton({
  label,
  name,
  onClick,
}: {
  label: string
  /** The accessible name, where the same label appears more than once in a form. */
  name?: string
  onClick: () => void
}) {
  return (
    <button type="button" aria-label={name} onClick={onClick} className={`${BUTTON} self-start`}>
      <Icon name="plus" size="sm" />
      {label}
    </button>
  )
}

/** Takes a row of an editor away, as tall as the fields in it. `name` says which one. */
export function RemoveButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <IconButton title={name} onClick={onClick} className="hover:text-danger! h-8!">
      <Icon name="close" size="sm" />
    </IconButton>
  )
}
