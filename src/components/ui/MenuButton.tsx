import { useCallback, useId, useRef, useState, type KeyboardEvent } from 'react'
import type { IconName } from '../../lib/icons'
import { Icon } from './Icon'
import { BUTTON, FOCUS } from '../editors/fieldStyles'
import { stepIndex } from '../../lib/listbox'
import { Popover } from './Popover'

export interface MenuItem {
  key: string
  label: string
  description?: string
  onSelect: () => void
  disabled?: boolean
  /** A heading the item sits under. Consecutive items with the same one share it. */
  group?: string
}

/**
 * A button that opens a short list of actions: "Add component", and later "Add a step".
 *
 * A disclosure rather than an ARIA `menu`: a button with `aria-expanded` that reveals
 * ordinary buttons. The menu role promises application-style keyboard handling that
 * screen readers then switch into, and a list of two or three actions gains nothing
 * from it. The arrow keys still move between the items, and Escape closes and returns
 * focus to the button.
 */
export function MenuButton({
  label,
  items,
  icon,
  iconOnly = false,
  align = 'start',
  keywords = false,
  className = '',
}: {
  /** The button's text, and so its accessible name. */
  label: string
  items: readonly MenuItem[]
  /** Drawn before the label, e.g. `plus` for a menu that adds things. */
  icon?: IconName
  /** Draw only the icon; `label` is then the button's name and its tooltip. */
  iconOnly?: boolean
  /** Which edge the list lines up with. `end` for a button at the right of a bar. */
  align?: 'start' | 'end'
  /**
   * Items are keywords with a sentence each ("as", then what it does): the keyword in
   * a column of its own, the sentence wrapping beside it, in a wider list.
   */
  keywords?: boolean
  className?: string
}) {
  const listId = useId()
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])

  const focusItem = (delta: number) => {
    const buttons = [
      ...(list.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []),
    ]
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
    buttons[stepIndex(at, delta, buttons.length)]?.focus()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && open) {
      event.preventDefault()
      focusItem(event.key === 'ArrowDown' ? 1 : -1)
    }
  }

  return (
    // The keydown handler sits on the wrapper because the keys it serves arrive from
    // whichever button in it has focus, the trigger or an item.
    // aislop-ignore-next-line jsx-a11y/no-static-element-interactions -- delegates arrow and Escape keys from the buttons inside it
    <div ref={wrapper} className={`relative inline-flex ${className}`} onKeyDown={onKeyDown}>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? label : undefined}
        onClick={(event) => {
          event.preventDefault()
          setOpen((o) => !o)
        }}
        className={
          iconOnly
            ? `${FOCUS} text-text-secondary hover:text-text-primary hover:bg-hover duration-fast flex size-8 items-center justify-center transition-colors motion-reduce:transition-none`
            : BUTTON
        }
      >
        {icon && <Icon name={icon} size={iconOnly ? 'md' : 'sm'} />}
        {!iconOnly && label}
      </button>
      {open && (
        <Popover container={wrapper} onDismiss={close} align={align}>
          <div
            ref={list}
            id={listId}
            className={`flex flex-col gap-px ${keywords ? 'max-h-[60vh] w-96 max-w-[80vw] overflow-y-auto' : 'min-w-48'}`}
          >
            {items.map((item, i) => [
              item.group !== undefined && item.group !== items[i - 1]?.group && (
                <div
                  key={`${item.key}-group`}
                  aria-hidden="true"
                  className="text-text-muted px-3 pt-3 pb-1 text-xs"
                >
                  {item.group}
                </div>
              ),
              <button
                key={item.key}
                type="button"
                disabled={item.disabled}
                // The description is said after the name rather than run into it, so
                // a disabled item reads "Link to Konnekt", then why it is off.
                aria-labelledby={item.description ? `${listId}-${item.key}-label` : undefined}
                aria-describedby={item.description ? `${listId}-${item.key}` : undefined}
                onClick={(event) => {
                  event.preventDefault()
                  setOpen(false)
                  trigger.current?.focus()
                  item.onSelect()
                }}
                className="hover:bg-hover focus-visible:bg-hover duration-fast flex w-full items-baseline gap-3 px-3 py-2 text-left text-base transition-colors outline-none disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
              >
                <span
                  id={`${listId}-${item.key}-label`}
                  className={
                    keywords
                      ? 'text-text-primary w-20 shrink-0 font-mono text-xs'
                      : 'text-text-primary whitespace-nowrap'
                  }
                >
                  {item.label}
                </span>
                {item.description && (
                  <span
                    id={`${listId}-${item.key}`}
                    className={`text-text-muted text-xs ${keywords ? 'leading-snug' : 'ml-auto whitespace-nowrap'}`}
                  >
                    {item.description}
                  </span>
                )}
              </button>,
            ])}
          </div>
        </Popover>
      )}
    </div>
  )
}
