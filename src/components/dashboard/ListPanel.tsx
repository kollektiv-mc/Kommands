import { useState } from 'react'
import type { SavedCommand } from '../../schema/saved'
import { fit } from '../../lib/paging'
import { useElementSize } from '../../lib/useElementSize'
import { FOCUS } from '../editors/fieldStyles'
import { CommandRow, ROW_HEIGHT } from './CommandRow'
import { DashboardPanel } from './DashboardPanel'

/** The height of the "N more" line in px, h-7 below. */
const MORE_HEIGHT = 28

/**
 * Recent, Quick or Linked: the rows that fit, and a line saying how many more there are,
 * which shows them all and lets the list scroll.
 */
export function ListPanel({
  title,
  empty,
  commands,
  collapsed,
  onToggle,
}: {
  title: string
  empty: string
  commands: readonly SavedCommand[]
  collapsed: boolean
  onToggle: () => void
}) {
  const [measure, size] = useElementSize<HTMLDivElement>()
  const [all, setAll] = useState(false)
  const fits =
    all || !size || commands.length * ROW_HEIGHT <= size.height
      ? commands.length
      : fit(size.height - MORE_HEIGHT, ROW_HEIGHT)
  const more = commands.length - fits
  return (
    <DashboardPanel
      title={title}
      count={commands.length}
      collapsed={collapsed}
      onToggle={onToggle}
      className={collapsed ? 'shrink-0' : 'h-70 lg:h-auto lg:flex-1'}
    >
      {commands.length === 0 ? (
        <p className="text-text-secondary px-3 pb-3">{empty}</p>
      ) : (
        <div
          ref={measure}
          className={`min-h-0 flex-1 ${all ? 'overflow-y-auto' : 'overflow-hidden'}`}
        >
          <ul>
            {commands.slice(0, fits).map((saved) => (
              <CommandRow key={saved.id} saved={saved} />
            ))}
          </ul>
          {more > 0 && (
            <button
              type="button"
              onClick={() => setAll(true)}
              className={`${FOCUS} text-text-muted hover:text-text-primary hover:bg-hover h-7 w-full px-3 text-left`}
            >
              {`${more} more`}
            </button>
          )}
        </div>
      )}
    </DashboardPanel>
  )
}
