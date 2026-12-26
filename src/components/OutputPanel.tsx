import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Segment } from '../schema/serialize'
import { outputStatus, statusMessage, type OutputStatus } from '../schema/output-status'
import { useLit, useOutputHover } from '../stores/useOutputHover'
import { Icon } from './ui/Icon'
import { IconButton } from './ui/IconButton'
import { Swap } from './ui/Swap'
import { Tooltip } from './ui/Tooltip'
import { PRIMARY, WARNING } from './editors/fieldStyles'

/**
 * The command, pinned above the form that builds it.
 *
 * Sticky, so a long `/give` never scrolls it away: the command is the product and the
 * form is how you reach it. The wrapper paints the sheet's own background so rows scroll under it rather
 * than through it, and reaches up over the gap above so nothing shows between the panel
 * and the top edge once it is pinned.
 *
 * Every line in it is always there, whatever the command's state, so nothing below
 * moves when the command becomes complete, too long, or empty: the status line changes
 * its words, never its height.
 */
export function OutputPanel({
  text,
  segments,
  saved,
  warnings,
  history,
  actions,
}: {
  text: string
  segments: readonly Segment[]
  /** Whether the saved command on screen is up to date, in words. Absent before a first save. */
  saved?: string
  /** Cross-argument rules the command breaks, already worded. */
  warnings: readonly string[]
  history: { undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean }
  /** The save controls, which the workbench is handed rather than knowing about. */
  actions?: ReactNode
}) {
  const status = outputStatus(segments, text)

  return (
    // As wide as the tiles below and no wider: `w-0 min-w-full` keeps the command line's own
    // length out of the sheet's width, which the tiles decide. On the pinned element itself:
    // in a wrapper of its own height it had nothing to stay pinned over.
    <div className="bg-overlay sticky top-0 z-10 -mt-2 w-0 min-w-full pt-2 pb-1.5">
      <section aria-label="Output" className="flex flex-col gap-2">
        {/* Wraps rather than squeezing: on a narrow panel the buttons drop under the
            command, which keeps its full width, instead of pushing it to nothing. */}
        <div className="flex flex-wrap items-start gap-2">
          {/* The whole command in view, wrapped, with room for two lines before anything
              below it moves. Past four it scrolls, so a long one never hides the form. */}
          <div className="bg-surface flex max-h-26 min-h-15.5 min-w-0 flex-1 basis-60 items-center-safe overflow-y-auto px-3 py-2.5">
            <CommandLine text={text} segments={segments} />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 pt-3.75">
            <IconButton title="Undo" onClick={history.undo} disabled={!history.canUndo}>
              <Icon name="undo" size="sm" />
            </IconButton>
            <IconButton title="Redo" onClick={history.redo} disabled={!history.canRedo}>
              <Icon name="redo" size="sm" />
            </IconButton>
            {actions}
            <CopyButton text={text} />
          </div>
        </div>
        <StatusLine status={status} saved={saved} />
        {warnings.map((message, i) => (
          <span key={i} className={WARNING}>
            {message}
          </span>
        ))}
      </section>
    </div>
  )
}

/**
 * The command drawn as its pieces.
 *
 * Each piece is keyed on its node and its text, so a piece whose text changes is a new
 * element and plays `.segments-live`'s one flash, and one that did not change is left
 * alone. The class goes on after the first paint, so opening a command does not flash
 * every piece at once.
 *
 * Read and pointed at, never selected: the Copy button takes the text, and resting on a
 * piece says what it is.
 */
function CommandLine({ text, segments }: { text: string; segments: readonly Segment[] }) {
  const code = useRef<HTMLElement>(null)
  useEffect(() => {
    code.current?.classList.add('segments-live')
  }, [])

  return (
    <code
      ref={code}
      className="min-w-0 cursor-default font-mono text-base leading-relaxed wrap-anywhere select-none"
    >
      {text === '' ? (
        <span className="text-text-muted">Nothing yet</span>
      ) : (
        segments.map((segment, i) => (
          <span key={`${segment.path}\u0000${segment.text}`}>
            {i > 0 && ' '}
            {/* `inline`, so a long piece still wraps with the line. */}
            <Tooltip label={segment.help ?? ''} delay="long" className="inline">
              <SegmentView segment={segment} />
            </Tooltip>
          </span>
        ))
      )}
    </code>
  )
}

function SegmentView({ segment }: { segment: Segment }) {
  const lit = useLit(segment.field)
  const hover = useOutputHover((s) => s.hover)
  const { field } = segment
  return (
    <span
      className={`segment segment-${segment.kind} ${lit ? 'segment-lit' : ''}`}
      onPointerEnter={field === undefined ? undefined : () => hover(field)}
      onPointerLeave={field === undefined ? undefined : () => hover(null)}
    >
      {segment.text}
    </span>
  )
}

const TONE: Record<OutputStatus['kind'], string> = {
  empty: 'text-text-secondary',
  incomplete: 'text-warning',
  chat: 'text-text-secondary',
  'command-block': 'text-warning',
  'too-long': 'text-danger',
}

/**
 * What stands between the command and being used, in one line that is always there: a
 * part still to fill or a length too long, and otherwise whether it is saved.
 *
 * An `<output>`, which is a polite live region, so a screen reader hears "Ready to paste
 * in chat" when the last missing part is filled rather than having to go and look.
 */
function StatusLine({ status, saved }: { status: OutputStatus; saved?: string }) {
  return (
    <div className="flex items-center gap-2 px-3">
      <output className={`flex min-w-0 flex-1 ${TONE[status.kind]}`}>
        <Swap text={(status.kind === 'chat' && saved) || statusMessage(status)} />
      </output>
      {'length' in status && (
        <span className="text-text-muted tabular-nums">{`${status.length.toLocaleString('en')} of ${status.limit.toLocaleString('en')}`}</span>
      )}
    </div>
  )
}

/**
 * Copy the command: the last step of every session, so the primary button.
 *
 * What it last did is remembered with the text it did it to, and shown only while that
 * is still the text on screen. So an edit resets it without an effect that would set
 * state after every keystroke. The clipboard API rejects when the document is not
 * focused or permission is refused, and the button says so rather than reporting
 * success.
 */
function CopyButton({ text }: { text: string }) {
  const [last, setLast] = useState<{ text: string; ok: boolean } | null>(null)
  const state = last?.text === text ? (last.ok ? 'copied' : 'failed') : 'idle'

  return (
    <button
      type="button"
      disabled={text === ''}
      onClick={() => {
        navigator.clipboard.writeText(text).then(
          () => setLast({ text, ok: true }),
          () => setLast({ text, ok: false }),
        )
      }}
      className={PRIMARY}
    >
      <Swap text={state === 'copied' ? 'Copied' : state === 'failed' ? 'Could not copy' : 'Copy'} />
    </button>
  )
}
