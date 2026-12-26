import { useState } from 'react'
import { fit, paginate } from '../../lib/paging'
import { useElementSize } from '../../lib/useElementSize'
import type { PinnedGenerator } from '../../storage/preferences'
import { PinnedGeneratorTile } from '../PinnedGeneratorTile'
import { Pager } from './Pager'

/** A generator block's least width and the gap between blocks, in px. */
const BLOCK_WIDTH = 120
const GAP = 6

/** The pinned generators: one row of blocks across the top, paging when there are more. */
export function PinnedPanel({
  generators,
  onUnpin,
}: {
  generators: readonly PinnedGenerator[]
  onUnpin: (generator: PinnedGenerator) => void
}) {
  const [measure, size] = useElementSize<HTMLUListElement>()
  const [page, setPage] = useState(0)
  if (generators.length === 0) return null
  const cols = Math.min(size ? fit(size.width, BLOCK_WIDTH, GAP) : 6, generators.length)
  const shown = paginate(generators, cols, page)
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <ul
        ref={measure}
        aria-label="Pinned generators"
        // eslint-disable-next-line no-restricted-syntax -- the column count is measured at runtime, which no static class can carry
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        className="grid min-w-0 flex-1 gap-1.5"
      >
        {shown.items.map((generator) => (
          <PinnedGeneratorTile
            key={generator.id}
            generator={generator}
            onUnpin={() => onUnpin(generator)}
          />
        ))}
      </ul>
      <Pager page={shown.page} pages={shown.pages} onPage={setPage} />
    </div>
  )
}
