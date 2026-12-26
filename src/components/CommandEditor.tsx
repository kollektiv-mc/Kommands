import { useEffect, useLayoutEffect } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { CommandWorkbench } from './CommandWorkbench'
import { SaveCommandBar } from './SaveCommandBar'
import { findVersion, requiredRange } from '../data/versions'
import { fingerprintOf } from '../schema/fingerprint'
import { canResume, changeNote, resumability, structureState } from '../schema/saved'
import { useCommandStore } from '../stores/useCommandStore'
import { useSavedCommandsStore } from '../stores/useSavedCommandsStore'
import { WARNING } from './editors/fieldStyles'

const route = getRouteApi('/app/dashboard/c/$commandId')
const editorRoute = getRouteApi('/app/dashboard/c')

/**
 * Why a saved tree was not restored. Three refusals, three different explanations —
 * "the command is gone", "the command was reshaped" and "this predates the check" are
 * the same outcome for very different reasons, and a user can act on the difference.
 */
const REFUSAL = {
  verified: null,
  stale:
    'Saved against an older shape of this command, so it opens empty. The text below is what it produced.',
  'unknown-command':
    'The command this was built for is not in this build. The text below is what it produced.',
  unverified:
    'Saved before Kommands recorded command shapes, so it cannot be verified and opens empty.',
} as const

/**
 * The editor for one command.
 *
 * In its own file, unlike the other routes' inline arrows, because it is the only one
 * that calls hooks — and the two lint rules that govern that leave no third option. An
 * arrow assigned to `component:` is, as far as `react-hooks/rules-of-hooks` can see, an
 * ordinary function calling `useState`, because the rule identifies a component by its
 * name. Naming it satisfies that rule and immediately trips
 * `react-refresh/only-export-components`, since the route file also exports a route
 * object. A separate file is what satisfies both.
 *
 * It reaches its route through `getRouteApi` rather than by importing `commandRoute`,
 * which would be a cycle: the route imports this component. The route id is a string
 * here and a typed one — the registered router is what makes `'/c/$commandId'`
 * resolve to this route's loader data rather than to `unknown`.
 */
export function CommandEditor() {
  const { definition, catalogue, registries, version } = route.useLoaderData()
  const commands = editorRoute.useLoaderData()
  const { commandId } = route.useParams()
  const { saved: savedId } = route.useSearch()

  const value = useCommandStore((s) => s.value)
  const loadValue = useCommandStore((s) => s.load)
  const reset = useCommandStore((s) => s.reset)
  const markOpened = useSavedCommandsStore((s) => s.markOpened)
  const saved = useSavedCommandsStore((s) =>
    savedId === undefined ? undefined : s.commands.find((c) => c.id === savedId),
  )

  // Whether the definition still has the shape this tree was built against, hashed from
  // the real definition this route already loaded. A tile answers the same question from
  // the committed fingerprint index and warns earlier, but the refusal still lands here,
  // at the moment of opening, which is where persistence.md wants it — and here it is
  // computed from the definition itself rather than from an index of it.
  const structure = saved ? structureState(saved, definition) : 'verified'
  const resumes = canResume(structure)
  // Opened, or switched, into a version that writes this command differently from the
  // one it was saved for: the tree loads, and what it emits here is this version's.
  const retraited = saved !== undefined && resumability(saved, version, findVersion) === 'retraited'

  // Before paint, so the workbench's first render is the saved command rather than an
  // empty one. `load` also restores the Repeat instance counter, which is why it is
  // an action rather than a plain assignment — see useCommandStore.load.
  //
  // Keyed on the saved command's *identity*, not its content: re-running on every
  // revision would overwrite what is being typed with what was last written.
  //
  // The `else reset()` is not belt-and-braces. Open a stale save for the definition you
  // were just editing and, without it, the store still holds the previous tree — which
  // reads exactly like a partial restore, the one outcome persistence.md forbids. It is
  // also what makes "no value from the stale tree reaches the workbench" assertable
  // rather than true by luck.
  useLayoutEffect(() => {
    if (!saved || saved.definitionId !== commandId) return
    if (resumes) loadValue(saved.value)
    else reset()
  }, [saved?.id, commandId, resumes, loadValue, reset]) // eslint-disable-line react-hooks/exhaustive-deps

  // Recorded on open, which is what the Recent panel orders by. Passive metadata: it
  // moves neither `revision` nor `updatedAt`, so it cannot reorder the Saved panel.
  useEffect(() => {
    if (saved) void markOpened(saved.id)
  }, [saved?.id, markOpened]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!definition) {
    const entry = commands[commandId]
    // A command another version has: the sheet stays, greyed, and says which versions.
    if (entry) {
      return (
        <p className="text-text-muted py-6 text-center text-sm">
          {`${entry.label} needs Minecraft ${requiredRange(entry.versions)}.`}
        </p>
      )
    }
    return (
      <p className="text-warning text-xs">{`${commandId} is not a command in ${version.id}.`}</p>
    )
  }

  // The command is named once, in the sheet's header (`CommandSwitcher`); no heading
  // or summary repeats it here, so the output and the fields are the whole sheet.
  return (
    <div className="flex flex-col gap-4">
      {saved && !resumes && (
        <section className="bg-surface flex flex-col gap-1 p-3">
          <span className={WARNING}>{REFUSAL[structure]}</span>
          {/*
            The degraded state persistence.md describes: still readable, still copyable,
            still sendable to Konnekt. What is not offered is a way to load the tree
            anyway — that is the partial restore, wearing a button.
          */}
          <code className="text-text-secondary font-mono text-xs break-all">{saved.preview}</code>
        </section>
      )}
      {retraited && (
        <p
          className={WARNING}
        >{`Saved for ${saved.version}, which writes this command differently.`}</p>
      )}
      <CommandWorkbench
        definition={definition}
        version={version}
        registries={registries}
        catalogue={catalogue}
        savedNote={(output) =>
          saved && resumes
            ? changeNote(saved, {
                value,
                preview: output,
                fingerprint: fingerprintOf(definition),
                version: version.id,
              })
            : undefined
        }
        actions={(output) => (
          <SaveCommandBar
            definition={definition}
            version={version}
            value={value}
            output={output}
            savedId={saved?.id}
          />
        )}
      />
    </div>
  )
}
