import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useBlocker, useNavigate } from '@tanstack/react-router'
import { flipIn, flipOut } from '../lib/flip'
import { morphIn, morphOut } from '../lib/morph'
import { FullscreenLayer } from '../lib/fullscreenLayer'
import { ConfirmDialog } from './ui/ConfirmDialog'
import { Icon } from './ui/Icon'
import { IconButton } from './ui/IconButton'
import { useDialogFocus } from '../lib/useDialogFocus'
import { useSheetSize } from '../lib/useSheetSize'
import { originElement, originOf, useUiStore } from '../stores/useUiStore'

/**
 * The editor, as a sheet centred over the dimmed dashboard.
 *
 * As big as the command it holds and no bigger: a command of three fields gets a small
 * sheet and a command with a preview a wide one. When the command or its choices change
 * what the sheet holds, the sheet glides to its new size (`useSheetSize`). Moving to
 * another command waits for the one on screen to fade out first, and the new one fades
 * in once the sheet has its size.
 *
 * Owns the whole open/close gesture: the entrance that grows out of the tile, the
 * exit that shrinks back into it, the dim behind, and the ways out: the close button and
 * Escape, which ask before throwing unsaved changes away. A press on the dim does nothing.
 *
 * Scoped to its layout container rather than to the viewport — `absolute`, not
 * `fixed` — so the app header stays visible and clickable, exactly as Konnekt's
 * maximize does. The product name in the header remains a way home while a command is
 * open.
 */
export function CommandOverlay({
  originKey,
  saved = false,
  label,
  header,
  contentKey,
  children,
}: {
  /** What this was opened from: the `data-origin` of the tile it grows out of. */
  originKey?: string
  /**
   * Whether what is open is a saved command, which has a tile on the dashboard to close
   * back into even when the editor was not opened from it (one just saved).
   */
  saved?: boolean
  /** Names the dialog for a screen reader. The command's label, when there is one. */
  label?: string
  /** The header band's own content: what is open, and the version it is built for. */
  header?: ReactNode
  /** What is shown: a change of it is a change of the whole content, not of a part. */
  contentKey?: string
  children: ReactNode
}) {
  const {
    stage,
    sheet: panel,
    header: band,
    frame,
    content,
    leave,
    settle,
  } = useSheetSize<HTMLDivElement>()
  const backdrop = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  /** Shows the tile the editor grew out of again; it stays hidden while it is open. */
  const reveal = useRef<(() => void) | null>(null)
  const openedFrom = useRef(originKey)
  /** Opened out of a tile, so it closes back into one. */
  const grew = useRef(false)
  // State rather than a ref, so the content below learns the element once it exists.
  const [layer, setLayer] = useState<HTMLDivElement | null>(null)
  /** A full-screen editor is over the sheet. */
  const [covered, setCovered] = useState(false)
  const area = useMemo(() => layer && { element: layer, cover: setCovered }, [layer])
  useDialogFocus(panel)
  const closing = useRef(false)
  /** The unsaved-changes question on screen, and what each answer does. */
  const [asking, setAsking] = useState<{ discard: () => void; keep: () => void } | null>(null)
  const navigate = useNavigate()
  const originFor = useUiStore((s) => s.originFor)

  /**
   * Where to collapse to, measured **now** rather than replayed from the open.
   *
   * The dashboard is still mounted, so the tile can be found and measured live. That
   * matters because the list may have re-sorted while the editor was open — saving
   * moves `updatedAt`, which reorders the Saved panel under the dim. Collapsing to
   * where the tile *is* is right; collapsing to where it *was* is a glitch that looks
   * like the animation missing.
   *
   * Falls back to the rect captured at open, and then to nothing, which `flipOut`
   * renders as a scale-down where the panel stands.
   */
  const collapseTo = useCallback(() => {
    if (originKey === undefined) return null
    return originOf(originElement(originKey)) ?? originFor(originKey)
  }, [originKey, originFor])

  const exit = useCallback(() => {
    if (closing.current) return
    closing.current = true
    const home = () => void navigate({ to: '/dashboard' })
    // Ends an open still playing, so the close measures the sheet where it stands.
    // Only the tile the sheet still stands for hides as it closes: one on show behind
    // it, such as a command just saved, stays on show.
    const standing = reveal.current !== null
    reveal.current?.()
    reveal.current = null
    // A popup (New command, a link) fades out as it came, unless it was saved meanwhile.
    const returns = grew.current || saved
    const tile = returns ? originElement(originKey) : null
    if (tile && panel.current && body.current) {
      const parts = { panel: panel.current, body: body.current, tile }
      if (morphOut(parts, backdrop.current, home, standing)) return
    }
    flipOut(panel.current, returns ? collapseTo() : null, backdrop.current, home)
  }, [collapseTo, navigate, panel, originKey, saved])

  /** Asks before throwing away unsaved changes; true when it is fine to go. */
  const mayLeave = useCallback(
    () =>
      useUiStore.getState().unsaved
        ? new Promise<boolean>((resolve) =>
            setAsking({
              discard: () => {
                setAsking(null)
                resolve(true)
              },
              keep: () => {
                setAsking(null)
                resolve(false)
              },
            }),
          )
        : Promise.resolve(true),
    [],
  )

  // The close button and Escape. Not a press on the dim around the sheet: a stray click
  // beside a form lost the whole command.
  const close = useCallback(() => {
    if (closing.current) return
    void mayLeave().then((go) => {
      if (go) exit()
    })
  }, [exit, mayLeave])

  // Another command, or the list: the one on screen fades out before the route changes,
  // and the new one is placed and faded in once the sheet has resized to it.
  useBlocker({
    shouldBlockFn: async ({ current, next }) => {
      // Compared decoded: a typed address has the id's colon as it is, a navigation has it escaped.
      const same = decodeURIComponent(next.pathname) === decodeURIComponent(current.pathname)
      if (closing.current || same) return false
      // Out of the editor some other way (the app header's way home): ask first too.
      if (!/^\/c(\/|$)/.test(next.pathname)) return !(await mayLeave())
      await leave()
      // In case the route lands on what is already shown, which no change of key reveals.
      window.setTimeout(settle, 1000)
      return false
    },
    enableBeforeUnload: false,
  })
  useLayoutEffect(settle, [contentKey, settle])

  useLayoutEffect(() => {
    if (!panel.current) return
    // Only from what the store says opened it: a URL opens with nothing to grow from,
    // even when a tile for the same command is on the dashboard underneath.
    const origin = originFor(originKey)
    grew.current = origin !== null
    const tile = origin === null ? null : originElement(originKey)
    reveal.current =
      tile && body.current
        ? morphIn({ panel: panel.current, body: body.current, tile }, backdrop.current)
        : null
    if (!reveal.current) return flipIn(panel.current, origin, backdrop.current)
    // The tile shows again when the editor goes, whichever way it goes.
    return () => reveal.current?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per mount, like the open it animates
  }, [])

  // Moved on to another command: the editor no longer stands for the tile it grew from.
  useEffect(() => {
    if (originKey === openedFrom.current) return
    reveal.current?.()
    reveal.current = null
  }, [originKey])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Something inside (the command switcher, a list) already took this Escape.
      if (event.key !== 'Escape' || event.defaultPrevented) return
      // One guard: a search field with something in it takes Escape for itself. The
      // command nav has one, and clearing a filter should not also close the editor.
      const target = event.target as HTMLElement | null
      if (target instanceof HTMLInputElement && target.type === 'search' && target.value !== '') {
        return
      }
      close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [close])

  return (
    <>
      {/*
        The dim: the canvas at half strength, so a theme change still reaches it.
        `aria-hidden` because the dashboard beneath is already `inert`; this element is
        a surface, not content.
      */}
      <div ref={backdrop} aria-hidden="true" className="bg-scrim absolute inset-0" />
      {/*
        The stage centres the sheet and lets presses through to the dim around it, which
        takes them and does nothing with them.
        `absolute`, not `fixed`, so the app header stays visible and clickable.
      */}
      <div
        ref={stage}
        className="pointer-events-none absolute inset-0 flex items-center justify-center p-2 sm:p-3"
      >
        <div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-label={label ?? 'Command editor'}
          tabIndex={-1}
          inert={covered}
          /*
            Opaque, and that is the fix rather than a preference: `bg-elevated` is
            translucent on purpose, and a layer over a grid of command tiles cannot afford
            that, since their text read through it. The size is the content's, written and
            animated by `useSheetSize`.
          */
          className="sheet pointer-events-auto relative outline-none"
        >
          <div aria-hidden="true" className="bg-overlay shadow-overlay absolute inset-0" />
          <div ref={body} className="relative flex h-full flex-col">
            {/*
              Laid out at the sheet's width, so it resizes with the sheet.
            */}
            <div ref={band} className="flex shrink-0 items-center gap-2 pt-3 pr-3 pb-1 pl-4">
              {header}
              <span className="flex-1" />
              <IconButton onClick={close} title="Close editor">
                <Icon name="close" size="sm" />
              </IconButton>
            </div>
            {/*
              The content at its own size in a frame of fixed size, clipped by the
              sheet while the sheet is smaller than it: nothing in here is laid out
              again while the sheet resizes around it.
            */}
            <div className="min-h-0 flex-1 overflow-hidden">
              <div ref={frame} className="relative">
                <div ref={content} className="sheet-content overflow-auto">
                  <FullscreenLayer.Provider value={area}>{children}</FullscreenLayer.Provider>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/*
        Where a full-screen editor opened from the sheet is drawn: the same area as the
        dim, over the sheet (and over its pinned output, which is raised), and still
        below the app header.
      */}
      <div ref={setLayer} className="pointer-events-none absolute inset-0 z-20" />
      {asking && (
        <ConfirmDialog
          title="Discard unsaved changes?"
          body="This command has changes you have not saved. Closing the editor throws them away."
          action="Discard"
          onConfirm={asking.discard}
          onCancel={asking.keep}
        />
      )}
    </>
  )
}
