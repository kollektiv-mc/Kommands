import type { ReactNode } from 'react'
import { FOCUS } from '../editors/fieldStyles'
import { Icon } from '../ui/Icon'

/**
 * A panel's name and how much is in it. Clicking anywhere on it folds the panel.
 *
 * The heading wraps the button, not the other way round: a heading inside a button is
 * invalid HTML. The count sits outside the button, under its stretched hit area, so the
 * heading's name does not change every time a command is saved. The chevron shows once
 * the pointer or the keyboard is on the title, and stays while the panel is folded.
 */
export function PanelTitle({
  title,
  count,
  collapsed,
  onToggle,
  spread = false,
}: {
  title: string
  count: number
  collapsed: boolean
  onToggle: () => void
  /** Fill the line, with the count at its far end. */
  spread?: boolean
}) {
  return (
    <div
      className={`group/title relative flex shrink-0 items-center gap-2 select-none ${spread ? 'h-10.5 px-3' : ''}`}
    >
      <h2>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          className={`${FOCUS} text-text-primary block text-sm font-semibold whitespace-nowrap after:absolute after:inset-0`}
        >
          {title}
        </button>
      </h2>
      <span className={`text-text-muted tabular-nums ${spread ? 'order-last ml-auto' : ''}`}>
        {count}
      </span>
      <Icon
        name="chevronDown"
        size="sm"
        className={`text-text-muted duration-fast transition-[transform,opacity] group-focus-within/title:opacity-100 group-hover/title:opacity-100 motion-reduce:transition-none pointer-coarse:opacity-100 ${
          collapsed ? '-rotate-90' : 'opacity-0'
        }`}
      />
    </div>
  )
}

/**
 * One block of the dashboard: its name over a body.
 *
 * A `<section>` with an `<h2>`, never an `<li>`, so the tiles inside are the only list
 * items on the page. Folding unmounts the body. The dashboard does not scroll, so the
 * space a folded panel gives up goes to its neighbours, which is why `className` sizes
 * the section from outside.
 */
export function DashboardPanel({
  className = '',
  children,
  ...title
}: {
  title: string
  count: number
  collapsed: boolean
  onToggle: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`bg-surface flex min-h-0 min-w-0 flex-col overflow-hidden ${className}`}>
      <PanelTitle {...title} spread />
      {!title.collapsed && children}
    </section>
  )
}
