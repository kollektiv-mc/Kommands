import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { RegistryLookup, SerializeContext, VersionDefinition } from '../data/versions/types'
import { CommandRenderer, type Catalogue } from './CommandRenderer'
import { embeddableIn } from '../data/catalogue'
import { evaluateConstraints } from '../schema/constraints'
import { fingerprintOf } from '../schema/fingerprint'
import { EMPTY_VALUE, serializeWithReport } from '../schema/serialize'
import type { CommandDefinition } from '../schema/types'
import { previewInputsKey, previewWrites, readPreviewInputs } from '../previews/inputs'
import { previewModule } from '../previews/registry'
import { useCommandStore } from '../stores/useCommandStore'
import { canRedo, canUndo } from '../stores/commandHistory'
import { originOf, pictureOf } from '../lib/editorMotion'
import { FullEditorHost } from './FullEditorHost'
import { PreviewCanvas } from './PreviewCanvas'
import { OutputPanel } from './OutputPanel'

/**
 * A definition, its editors, and the command they produce.
 *
 * Like the renderer it knows nothing about which command it is showing. It exists so
 * the two halves — editing and output — share one value tree and re-render together.
 */
export function CommandWorkbench({
  definition,
  version,
  registries,
  catalogue = {},
  actions,
  savedNote,
}: {
  definition: CommandDefinition
  version: VersionDefinition
  /** The target version's registries. Loaded by the route, so the chunk stays lazy. */
  registries: RegistryLookup
  /**
   * Every command a `@any` Ref may embed.
   *
   * Supplied by the route, which has already loaded the whole map to find this
   * definition in it. Without it `/execute … run` has nothing to offer and nothing to
   * serialize, which is what made it emit a dangling `run` in the app while passing
   * its tests — the tests passed a resolver and the app did not.
   */
  catalogue?: Catalogue
  /**
   * Rendered inside the output panel, given the serialized command.
   *
   * A render prop rather than a `<SaveCommandBar>` imported here, for two reasons.
   * This component is the one that already holds the serialized string, and a caller
   * that wanted it would have to call `serializeCommand` a second time on the same
   * tree, the expensive call in this render. And knowing about saving
   * would give the workbench a dependency on persistence that nothing about editing
   * needs; a fixture test renders it today with no store at all.
   */
  actions?: (output: string) => ReactNode
  /** Whether the saved command being edited is up to date, given the serialized command. */
  savedNote?: (output: string) => string | undefined
}) {
  const stored = useCommandStore((s) => s.value)
  const setArg = useCommandStore((s) => s.setArg)
  const setFlag = useCommandStore((s) => s.setFlag)
  const setChoice = useCommandStore((s) => s.setChoice)
  const setMany = useCommandStore((s) => s.setMany)
  const addInstance = useCommandStore((s) => s.addInstance)
  const reorderRepeat = useCommandStore((s) => s.reorderRepeat)
  const setRef = useCommandStore((s) => s.setRef)
  const reset = useCommandStore((s) => s.reset)
  const undo = useCommandStore((s) => s.undo)
  const redo = useCommandStore((s) => s.redo)
  const history = useCommandStore((s) => s.history)

  /**
   * Undo and redo from the keyboard, unconditionally.
   *
   * Deliberately not skipped while a text field has focus, which is the usual
   * compromise and the wrong one here. Every editor in this app is a controlled input
   * over the value tree, so the browser's own undo stack for one of them is already
   * out of step with what is on screen - React rewrites the value on each render and
   * the native stack does not hear about it. Leaving `Ctrl+Z` to the browser inside a
   * field would mean undo did something different depending on where the caret was.
   *
   * What makes taking it over feel native rather than blunt is the coalescing in
   * `commandHistory.ts`: a burst of typing in one field is one step, so undo inside a
   * field undoes what was typed there, which is what the browser would have done.
   */
  //
  // Not while a full-screen editor is open: it has its own document and its own undo,
  // and one key undoing both would step the form back underneath it.
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    if (editing) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return
      event.preventDefault()
      if (event.shiftKey) redo()
      else undo()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [undo, redo, editing])

  /**
   * Which definition shape the stored value belongs to.
   *
   * Values are keyed by path, and a path means nothing outside the definition it was
   * built against — `/2` is an item in one command and a block position in the next.
   * Keyed on the fingerprint rather than the id, so switching to a version where the
   * same command has another shape clears the value, and switching to one where it has
   * the same shape keeps it.
   * Clearing in an effect alone would leave one render showing the previous command's
   * values under this one's labels, so the guard is read during render and the effect
   * only catches the store up.
   */
  const shape = useMemo(() => fingerprintOf(definition), [definition])
  const [shownFor, setShownFor] = useState(shape)
  useEffect(() => {
    if (shownFor === shape) return
    reset()
    setShownFor(shape)
  }, [shape, shownFor, reset])
  const value = shownFor === shape ? stored : EMPTY_VALUE

  const ctx: SerializeContext = useMemo(
    () => ({ traits: version.traits, registries }),
    [version, registries],
  )

  // What this command may embed, rather than everything that exists. Filtered here so
  // the picker and the serializer read the same set and cannot disagree.
  const embeddable = useMemo(() => embeddableIn(catalogue, definition), [catalogue, definition])
  const resolve = useMemo(() => (id: string) => embeddable[id], [embeddable])

  // Memoised on the tree, which the store replaces on every edit and on nothing else,
  // so a render for any other reason (a hover, a popover opening) does not walk the
  // command again.
  const report = useMemo(
    () => serializeWithReport(definition, value, ctx, { resolve }),
    [definition, value, ctx, resolve],
  )
  const warnings = useMemo(
    () => evaluateConstraints(definition, value).map((w) => w.message),
    [definition, value],
  )

  /**
   * The preview's inputs, and nothing else.
   *
   * `readPreviewInputs` runs every render — it reads a handful of paths, which is
   * cheaper than deciding whether to — but its *result* is memoised on a key built from
   * the declared inputs alone. So typing in an argument the module never declared
   * leaves `values` referentially identical and the module does not recompute, which is
   * what docs/health-checklist.md § 4 asks for.
   */
  const binding = definition.preview
  const module = binding === undefined ? undefined : previewModule(binding.module)
  const inputs = binding === undefined ? {} : readPreviewInputs(definition, binding, value)
  const inputsKey = previewInputsKey(inputs)
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the key *is* the dependency
  const previewValues = useMemo(() => inputs, [inputsKey])

  // The module's own full-screen editor, when it has one: opened from the preview's
  // tile, and written back into the tree as one undo step when it is done.
  const box = useRef<HTMLDivElement>(null)
  // The picture is taken on the click, while the preview's canvas is still mounted: the
  // editor's first frame is the one that unmounts it.
  const [picture, setPicture] = useState<string | null>(null)
  const origin = () => {
    if (box.current === null) return null
    const now = originOf(box.current)
    return { rect: now.rect, picture: now.picture ?? picture }
  }
  const loadEditor = module?.editor
  const finishEditing = (updates: Readonly<Record<string, unknown>> | null) => {
    if (updates !== null && binding !== undefined) {
      setMany(previewWrites(definition, binding, value, updates))
    }
    setEditing(false)
  }

  return (
    <>
      {/* Inert while a full-screen editor covers it, so neither the keyboard nor a screen
        reader reaches the form underneath. */}
      <div className="flex flex-col gap-3" inert={editing}>
        {/*
        The output first, above the form that produces it, and pinned there: the
        command is the product and the editors are how you reach it. Still ahead of
        the preview, as `.claude/rules/previews.md` requires.
      */}
        {/* As wide as the tiles below and no wider: `w-0 min-w-full` keeps the command
          line's own length out of the sheet's width, which the tiles decide. */}
        <div className="w-0 min-w-full">
          <OutputPanel
            text={report.text}
            segments={report.segments}
            saved={savedNote?.(report.text)}
            warnings={warnings}
            history={{ undo, redo, canUndo: canUndo(history), canRedo: canRedo(history) }}
            actions={actions?.(report.text)}
          />
        </div>

        <CommandRenderer
          definition={definition}
          value={value}
          ctx={ctx}
          actions={{ setArg, setFlag, setChoice, addInstance, reorderRepeat, setRef }}
          catalogue={embeddable}
          forced={report.forced}
          // A tile of its own, beside the fields, and still separate from the output: the
          // preview is an aid and the command is the product, so nothing else can be
          // taken down by a preview that fails to load.
          preview={
            module !== undefined && (
              <PreviewCanvas
                module={module}
                values={previewValues}
                registry={registries}
                editor={
                  loadEditor === undefined
                    ? undefined
                    : {
                        open: editing,
                        onOpen: () => {
                          setPicture(box.current === null ? null : pictureOf(box.current))
                          setEditing(true)
                        },
                        warm: () => void loadEditor().catch(() => undefined),
                        box,
                        picture,
                      }
                }
              />
            )
          }
        />
      </div>
      {editing && loadEditor !== undefined && (
        <FullEditorHost
          load={loadEditor}
          values={previewValues}
          registry={registries}
          origin={origin}
          onDone={finishEditing}
        />
      )}
    </>
  )
}
