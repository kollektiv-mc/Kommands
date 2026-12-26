import { Autocomplete } from '@base-ui/react/autocomplete'
import { Collapsible } from '@base-ui/react/collapsible'
import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { filterOptions, groupOptions, type ListOption, type OptionNode } from '../../lib/listbox'
import { reducedMotion } from '../../lib/useMotion'
import { useSlidingMark } from '../../lib/useSlidingMark'
import { FIELD } from '../editors/fieldStyles'
import { Icon } from './Icon'

/** The most options shown at once, and the length past which dotted ids are grouped. */
const LIMIT = 50

/**
 * A text field completed from a list: the replacement for `<input list>` and a
 * `<datalist>`. Base UI's Autocomplete holds the focus, keyboard, placement and ARIA;
 * this holds the look and what the list offers.
 *
 * Free text is always accepted, and every keystroke reaches `onChange` exactly as it
 * would from a plain input. The list only suggests: the registries are large and their
 * ids long, so a field that refused what it did not recognise would be unusable mid-word,
 * and existence is a validator's job, which warns rather than blocks.
 *
 * Opens on typing, on ArrowDown, or on a pointer press, and not on focus, so tabbing
 * through a form does not throw a list open over every field it passes. The list is
 * capped at `LIMIT` options, and the footer says how many matched, so a registry of
 * 1333 items does not put 1333 options in the document on every keystroke. A longer list
 * whose ids are dotted paths, as the sounds are, opens as nested groups instead.
 */
export function Combobox({
  id,
  value,
  options,
  onChange,
  onCommit,
  placeholder,
  invalid,
  className = 'w-full',
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
}: {
  id?: string
  value: string
  options: readonly ListOption[]
  onChange: (value: string) => void
  /**
   * A value was settled on: an option picked, or Enter pressed on typed text. For a
   * field that adds what it is given to a list and empties itself, where every
   * keystroke reaching `onChange` cannot be read as a choice.
   */
  onCommit?: (value: string) => void
  placeholder?: string
  invalid?: boolean
  className?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
}) {
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState<string>()
  // Filtering is on what was typed since the list opened, not on the value alone:
  // opening a field that already holds a full registry id should offer the list, not the
  // single option that matches it.
  const [query, setQuery] = useState('')

  const matches = useMemo(() => filterOptions(options, query), [options, query])
  const groups = useMemo(
    () =>
      options.length > LIMIT && options.some((option) => option.label.includes('.'))
        ? groupOptions(options)
        : undefined,
    [options],
  )
  const nested = groups !== undefined && query.trim() === ''
  const shown = useMemo(() => matches.slice(0, LIMIT), [matches])

  const { container: list, mark } = useSlidingMark<HTMLDivElement, HTMLSpanElement>(
    '[data-highlighted]',
    `${highlighted}:${query}:${open}`,
  )

  return (
    <Autocomplete.Root
      mode="none"
      openOnInputClick
      open={open}
      onOpenChange={(next, { reason }) => {
        setOpen(next)
        if (next && reason !== 'input-change') setQuery('')
      }}
      value={value}
      onValueChange={(next, { reason }) => {
        if (reason === 'input-change') {
          setQuery(next)
          setOpen(true)
          // The new matches are read from the top, wherever the last ones were scrolled to.
          // Optional because jsdom does not define it.
          list.current?.scrollTo?.({ top: 0 })
          onChange(next)
        } else if (reason === 'item-press') {
          onChange(next)
          onCommit?.(next)
        }
      }}
      onItemHighlighted={setHighlighted}
    >
      <Autocomplete.InputGroup className={`relative flex ${className}`}>
        <Autocomplete.Input
          id={id}
          spellCheck={false}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          placeholder={placeholder}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              // Closed, Base UI would empty the field: Escape is the editor's then.
              event.preventBaseUIHandler()
              if (!open) return
              event.preventDefault()
              // The editor overlay closes on Escape too. This one only meant "shut the list".
              event.stopPropagation()
              setOpen(false)
            } else if (event.key === 'Enter' && highlighted === undefined) {
              if (open || onCommit) event.preventDefault()
              setOpen(false)
              if (value.trim() !== '') onCommit?.(value)
            }
          }}
          className={`${FIELD} w-full pr-7!`}
        />
        <Autocomplete.Trigger
          aria-label={`${ariaLabel ?? 'Field'}: show suggestions`}
          className="text-text-muted hover:text-text-primary duration-fast absolute inset-y-0 right-0 flex items-center px-2 transition-colors motion-reduce:transition-none"
        >
          <Icon
            name="chevronDown"
            size="sm"
            className={`duration-fast transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          />
        </Autocomplete.Trigger>
      </Autocomplete.InputGroup>
      <Autocomplete.Portal container={document.getElementById('root') ?? document.body}>
        <Autocomplete.Positioner align="start" className="z-50">
          <Autocomplete.Popup
            // One width for a grouped list, set by the longest sound id, or it would jump
            // wider as a group opens and with each key. One height with or without the
            // footer, or typing would flip it over the field.
            className={`popover popover-enter bg-floating shadow-overlay flex max-h-[min(16rem,var(--available-height))] max-w-(--available-width) min-w-(--anchor-width) flex-col p-1 ${groups ? 'w-104' : ''}`}
          >
            <Autocomplete.List
              ref={list}
              aria-label={ariaLabel && `${ariaLabel} suggestions`}
              className="relative flex min-h-0 flex-col gap-px overflow-y-auto"
            >
              <span ref={mark} aria-hidden="true" className="slide-mark bg-hover" />
              {nested ? (
                <NestedOptions nodes={groups} selected={value} />
              ) : (
                <FlatOptions options={shown} selected={value} />
              )}
            </Autocomplete.List>
            <Autocomplete.Status className="text-text-muted text-xs">
              {matches.length === 0 && (
                <p className="px-3 py-1.5">Nothing matches. What you typed is used as it is.</p>
              )}
              {!nested && matches.length > shown.length && (
                <p className="px-3 pt-2 pb-1.5">
                  {`Showing ${shown.length} of ${matches.length}. Keep typing to narrow it.`}
                </p>
              )}
            </Autocomplete.Status>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}

const ROW =
  'relative flex cursor-default items-center gap-2 px-3 py-2 font-mono text-xs text-text-primary'

function Option({
  option,
  label = option.label,
  selected,
}: {
  option: ListOption
  label?: string
  selected: string
}) {
  const isSelected = option.value === selected
  return (
    <Autocomplete.Item
      value={option.value}
      // Named by the whole id and described by the line beside it: "break" alone does not
      // say which block, and a description read into the name runs the two together.
      aria-label={option.label}
      aria-description={option.description}
      aria-selected={isSelected}
      className={ROW}
    >
      <Icon name="check" size="sm" className={isSelected ? 'text-text-secondary' : 'opacity-0'} />
      <span className="min-w-0 truncate">{label}</span>
      {option.description && (
        <span className="text-text-muted ml-auto pl-3 font-sans whitespace-nowrap">
          {option.description}
        </span>
      )}
    </Autocomplete.Item>
  )
}

const FlatOptions = memo(function FlatOptions({
  options,
  selected,
}: {
  options: readonly ListOption[]
  selected: string
}) {
  return options.map((option) => <Option key={option.value} option={option} selected={selected} />)
})

const holds = (node: OptionNode, value: string): boolean =>
  'option' in node
    ? node.option.value === value
    : node.children.some((child) => holds(child, value))

/** The groups, and the options left over, opened down to the one the field holds. */
const NestedOptions = memo(function NestedOptions({
  nodes,
  selected,
}: {
  nodes: readonly OptionNode[]
  selected: string
}) {
  const start = useRef<HTMLSpanElement>(null)
  // Set on the list itself: `scrollIntoView` would also scroll the sheet, since the
  // popup is not in its place until after this runs.
  useLayoutEffect(() => {
    const list = start.current?.parentElement
    const option = list?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (list && option) list.scrollTop = option.offsetTop - list.clientHeight / 2
  }, [])
  return (
    <>
      <span ref={start} hidden />
      {nodes.map((node) => (
        <Node
          key={'option' in node ? node.option.value : node.key}
          node={node}
          selected={selected}
        />
      ))}
    </>
  )
})

function Node({ node, selected }: { node: OptionNode; selected: string }) {
  if ('option' in node)
    return <Option option={node.option} label={node.label} selected={selected} />
  return <Group group={node} selected={selected} />
}

function Group({
  group,
  selected,
}: {
  group: Extract<OptionNode, { key: string }>
  selected: string
}) {
  const [open, setOpen] = useState(() => holds(group, selected))
  const box = useRef<HTMLDivElement>(null)
  return (
    <Collapsible.Root ref={box} open={open} className="flex flex-col gap-px">
      <Autocomplete.Item
        value={group.key}
        // `aria-expanded` is not allowed on an option, so the state is in the name.
        aria-label={`${group.label}, ${open ? 'open' : 'closed'} group`}
        // A press opens the group in place of filling the field with its name.
        onClick={(event) => {
          event.preventBaseUIHandler()
          setOpen(!open)
        }}
        onMouseUp={(event) => event.preventBaseUIHandler()}
        className={ROW}
      >
        <Icon
          name="chevronDown"
          size="sm"
          className={`text-text-muted duration-panel ease-standard transition-transform motion-reduce:transition-none ${open ? '' : '-rotate-90'}`}
        />
        <span className="min-w-0 truncate">{group.label}</span>
      </Autocomplete.Item>
      <Collapsible.Panel
        render={<Autocomplete.Group aria-label={group.label} />}
        className="option-group flex flex-col gap-px pl-4"
        onTransitionEnd={(event) => {
          if (event.target !== event.currentTarget || !open) return
          // A group opened at the foot of the list has its options out of view.
          box.current?.scrollIntoView({
            block: 'nearest',
            behavior: reducedMotion() ? 'auto' : 'smooth',
          })
        }}
      >
        {group.children.map((node) => (
          <Node
            key={'option' in node ? node.option.value : node.key}
            node={node}
            selected={selected}
          />
        ))}
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
