import { Icon } from '../ui/Icon'
import { IconButton } from '../ui/IconButton'

/** Back and forward around "1 of 2", for a panel that pages. Nothing when one page holds it all. */
export function Pager({
  page,
  pages,
  onPage,
}: {
  page: number
  pages: number
  onPage: (page: number) => void
}) {
  if (pages <= 1) return null
  return (
    <span className="text-text-secondary flex shrink-0 items-center gap-0.5">
      <IconButton title="Previous page" disabled={page === 0} onClick={() => onPage(page - 1)}>
        <Icon name="chevronLeft" size="sm" />
      </IconButton>
      <span className="min-w-12 text-center tabular-nums">{`${page + 1} of ${pages}`}</span>
      <IconButton title="Next page" disabled={page === pages - 1} onClick={() => onPage(page + 1)}>
        <Icon name="chevronRight" size="sm" />
      </IconButton>
    </span>
  )
}
