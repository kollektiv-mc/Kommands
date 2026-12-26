import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { storageKind, useSavedCommandsStore } from '../stores/useSavedCommandsStore'
import { useDashboardStore } from '../stores/useDashboardStore'
import { usePinnedGeneratorsStore } from '../stores/usePinnedGeneratorsStore'
import { originOf, useUiStore } from '../stores/useUiStore'
import { PinnedPanel } from './dashboard/PinnedPanel'
import { SavedPanel } from './dashboard/SavedPanel'
import { ListPanel } from './dashboard/ListPanel'
import { PANELS, arrange, type PanelId } from './dashboard/panels'
import { loadFingerprints } from '../data/loadGenerated'
import { VERSIONS } from '../data/versions'
import { useVersionStore } from '../stores/useVersionStore'
import type { SavedCommand } from '../schema/saved'
import { ConfirmDialog } from './ui/ConfirmDialog'
import { BUTTON, WARNING } from './editors/fieldStyles'

/**
 * The dashboard: pinned generators over the saved commands, beside Recent, Quick and
 * Linked to Konnekt.
 *
 * Each panel is a view rather than a folder: Saved is all of them, Recent the ones
 * opened lately, Quick the pinned ones, so a command can show in more than one at once.
 * Pinned generators read a different collection.
 *
 * On a wide window the dashboard fills it and never scrolls: the saved
 * tiles page, and only the browser and a list opened in full scroll. Narrower than `lg` the panels stack and the page scrolls instead.
 *
 * Tiles read each command's cached `preview`, and pinned generators a label snapshotted
 * at pin time, so the dashboard never loads the command skeletons or registries.
 */
export function Dashboard() {
  const commands = useSavedCommandsStore((s) => s.commands)
  const status = useSavedCommandsStore((s) => s.status)
  const error = useSavedCommandsStore((s) => s.error)
  const load = useSavedCommandsStore((s) => s.load)
  const remove = useSavedCommandsStore((s) => s.remove)
  const pin = useSavedCommandsStore((s) => s.pin)
  const link = useSavedCommandsStore((s) => s.link)
  const group = useSavedCommandsStore((s) => s.group)
  const tag = useSavedCommandsStore((s) => s.tag)

  const hydrate = useDashboardStore((s) => s.hydrate)
  const collapsed = useDashboardStore((s) => s.collapsed)
  const toggleCollapsed = useDashboardStore((s) => s.toggleCollapsed)
  const order = useDashboardStore((s) => s.order)
  const reorder = useDashboardStore((s) => s.reorder)
  const groups = useDashboardStore((s) => s.groups)
  const addGroup = useDashboardStore((s) => s.addGroup)

  const pinnedGenerators = usePinnedGeneratorsStore((s) => s.pinned)
  const hydratePins = usePinnedGeneratorsStore((s) => s.hydrate)
  const togglePin = usePinnedGeneratorsStore((s) => s.toggle)

  // Only the standalone build writes the file Konnekt reads, so only it can link.
  const linkable = storageKind() === 'file'

  /** The command the delete dialog is asking about: a delete cannot be undone. */
  const [removing, setRemoving] = useState<SavedCommand | null>(null)
  const keep = useCallback(() => setRemoving(null), [])

  const openFrom = useUiStore((s) => s.openFrom)
  const navigate = useNavigate()

  // Every version's fingerprint index (~1.6 KB gzipped each), so a tile can warn that a
  // command will not reopen as saved before it is opened. Each saved command is judged
  // against its own version's index, since it opens in that version. Null until all
  // arrive; a failure leaves it null, and the editor still refuses on open.
  const [fingerprints, setFingerprints] = useState<Readonly<
    Record<string, Readonly<Record<string, string>>>
  > | null>(null)

  useEffect(() => {
    void load()
    hydrate()
    hydratePins()
  }, [load, hydrate, hydratePins])

  useEffect(() => {
    let live = true
    Promise.all(VERSIONS.map((v) => loadFingerprints(v).then((index) => [v.id, index] as const)))
      .then((entries) => {
        if (live) setFingerprints(Object.fromEntries(entries))
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])

  const saved = useMemo(() => arrange(commands, order), [commands, order])
  const lenses = useMemo(
    () =>
      PANELS.filter((panel) => panel.id !== 'saved').map((panel) => ({
        panel,
        commands: panel.select(commands),
      })),
    [commands],
  )

  if (status === 'unavailable') {
    return (
      <section className="bg-surface flex flex-col items-start gap-3 p-3">
        <p className="text-text-secondary">
          This browser is not letting the page store anything, so commands cannot be saved here. The
          generator itself works.
        </p>
        <Link to="/c" className={BUTTON}>
          Open the generator
        </Link>
      </section>
    )
  }

  if (status === 'idle' || status === 'loading') {
    return <p className="text-text-muted p-3">Loading saved commands…</p>
  }

  const isCollapsed = (id: PanelId) => collapsed.includes(id)

  return (
    <div className="flex flex-col gap-1.5 lg:grid lg:h-full lg:grid-cols-[minmax(0,1fr)_--spacing(85)] lg:grid-rows-[minmax(0,1fr)]">
      <h1 className="sr-only">Dashboard</h1>
      <div className="flex min-h-0 min-w-0 flex-col gap-1.5">
        {error && <p className={`${WARNING} bg-surface shrink-0 p-3`}>{error}</p>}
        <PinnedPanel generators={pinnedGenerators} onUnpin={togglePin} />
        <SavedPanel
          commands={saved}
          empty={PANELS.find((panel) => panel.id === 'saved')?.empty ?? ''}
          groups={groups}
          fingerprints={fingerprints}
          linkable={linkable}
          collapsed={isCollapsed('saved')}
          onToggle={() => toggleCollapsed('saved')}
          actions={{
            onEdit: (command, element) => {
              // Captured at the click, because a rect is a fact about this paint.
              openFrom(command.id, originOf(element))
              // A saved command opens in the version it was saved for.
              useVersionStore.getState().choose(command.version)
              void navigate({
                to: '/c/$commandId',
                params: { commandId: command.definitionId },
                search: { saved: command.id },
              })
            },
            onRemove: setRemoving,
            onPin: (command) => void pin(command.id, command.pinned !== true),
            onLink: (command) => void link(command.id, command.linked !== true),
            onReorder: reorder,
            onGroup: (id, name) => void group(id, name),
            onTags: (id, tags) => void tag(id, tags),
            onAddGroup: addGroup,
          }}
        />
      </div>
      <div className="flex min-h-0 min-w-0 flex-col gap-1.5">
        {lenses.map(({ panel, commands: shown }) => (
          <ListPanel
            key={panel.id}
            title={panel.title}
            empty={panel.empty}
            commands={shown}
            collapsed={isCollapsed(panel.id)}
            onToggle={() => toggleCollapsed(panel.id)}
          />
        ))}
      </div>
      {removing && (
        <ConfirmDialog
          title={`Delete ${removing.name}?`}
          body="This cannot be undone."
          action="Delete"
          onCancel={keep}
          onConfirm={() => {
            setRemoving(null)
            void remove(removing.id)
          }}
        />
      )}
    </div>
  )
}
