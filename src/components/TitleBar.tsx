import { useCallback, useEffect, useState } from 'react'
import { Link, useMatchRoute } from '@tanstack/react-router'
import {
  hasWindowChrome,
  minimiseWindow,
  quitWindow,
  toggleMaximiseWindow,
  windowIsMaximised,
} from '../lib/window'
import { IconButton } from './ui/IconButton'
import { Icon } from './ui/Icon'
import { PRIMARY } from './editors/fieldStyles'

/** Minimise, maximise and close: as tall as the bar and as wide, like the system's own. */
const WINDOW_CONTROL = 'titlebar-no-drag h-full! w-11.5!'

/**
 * The app's own title bar: the wordmark, the settings gear, and — in the desktop
 * window — the window controls.
 *
 * It replaces a header that carried the product name beside the string "Java Edition
 * 1.21.1". That line was a claim the app makes everywhere else and better: every
 * command page serialises for the target version, and a version stated once in chrome
 * is the copy that goes stale the day a second version lands.
 *
 * Modelled on Konnekt's `TitleBar` deliberately and closely, because the two products
 * are one suite and a user who has both should not have to learn two window bars.
 * Same order (wordmark, main action, gear, divider, minimise, maximise, close), same
 * height, same `danger` tone on the only irreversible control, same hairline separating
 * the app's controls from the window's.
 *
 * The height is Konnekt's for a reason worth repeating rather than looking up: the
 * runtime arms a 6px resize border along the top of the webview and checks it before
 * anything else, so any part of a control inside that band presses the window edge
 * instead of the control. New command and the gear start at 9px and below. The window
 * controls fill the bar's height, as the system's own do, and lose that strip.
 */
export function TitleBar({ onOpenSettings }: { onOpenSettings: () => void }) {
  // Read once per mount rather than per render: whether this surface has a window is
  // fixed for the life of the page, and re-asking on every paint would suggest
  // otherwise. Not module-level, because a module read could land before Wails
  // attaches its runtime.
  const [chrome] = useState(hasWindowChrome)
  const [maximised, setMaximised] = useState(false)

  // No Wails event reports a change of window state, so the DOM's own resize event
  // stands in: maximising, restoring, snapping to an edge and unsnapping all resize
  // the webview, and nothing that leaves its size alone changes the answer.
  // Trailing-debounced because dragging a window edge fires this continuously and each
  // sync is an IPC round trip. Konnekt's bar solves it the same way, for the same
  // absent event.
  useEffect(() => {
    if (!chrome) return
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const sync = () => {
      void windowIsMaximised().then((value) => {
        if (live) setMaximised(value)
      })
    }
    const onResize = () => {
      clearTimeout(timer)
      timer = setTimeout(sync, 120)
    }
    sync()
    window.addEventListener('resize', onResize)
    return () => {
      live = false
      clearTimeout(timer)
      window.removeEventListener('resize', onResize)
    }
  }, [chrome])

  const matchRoute = useMatchRoute()
  const editing = matchRoute({ to: '/c', fuzzy: true }) !== false

  const toggleMaximise = useCallback(() => {
    // Flip the glyph now rather than waiting on the debounced round trip: it is this
    // control's own state, and 120ms of the old icon reads as a dropped click. The
    // listener corrects it if the window disagreed.
    setMaximised((was) => !was)
    toggleMaximiseWindow()
  }, [])

  return (
    <header className="titlebar-drag flex h-11.5 shrink-0 items-center">
      {/*
        The drag half, and the only place the wordmark can be. `flex-1` so the empty
        space beside it drags too, and so double-click-to-maximise — which no runtime
        gives for free — covers that space without also firing when a double-click
        lands on a button. The buttons sit outside this element rather than inside it,
        which is cheaper than stopping propagation on each one.

        Still a `<Link>`, not a label. The editor covers the whole viewport and the
        dashboard is the only way back to what has been saved, so the product name has
        to be the way there — it is where everyone reaches for it anyway.
      */}
      <div
        onDoubleClick={chrome ? toggleMaximise : undefined}
        className="flex h-full min-w-0 flex-1 items-center pl-4"
      >
        <Link
          to="/dashboard"
          className="titlebar-no-drag text-text-primary focus-visible:ring-focus text-sm font-semibold outline-none"
        >
          Kommands
        </Link>
      </div>

      {!editing && (
        // A plain popup: no tile to grow from, so the editor fades in and out.
        <Link to="/c" className={`titlebar-no-drag ${PRIMARY} mr-3 h-7!`}>
          New command
        </Link>
      )}
      <div className={`flex h-full items-center ${chrome ? '' : 'pr-3'}`}>
        <IconButton className="titlebar-no-drag" onClick={onOpenSettings} title="Settings">
          <Icon name="settings" />
        </IconButton>
        {chrome && (
          <>
            {/*
              One hairline between the app's control and the window's. The close button
              is the only irreversible thing in this bar, and grouping by gap alone
              leaves it four pixels from a gear that opens a dialog.
            */}
            <div className="border-l-hairline border-border-hover ml-3 h-5" />
            <IconButton className={WINDOW_CONTROL} onClick={minimiseWindow} title="Minimize window">
              <Icon name="minus" size="sm" />
            </IconButton>
            <IconButton
              className={WINDOW_CONTROL}
              onClick={toggleMaximise}
              title={maximised ? 'Restore window' : 'Maximize window'}
            >
              <Icon name={maximised ? 'restore' : 'square'} size="sm" />
            </IconButton>
            <IconButton
              className={WINDOW_CONTROL}
              tone="danger"
              onClick={quitWindow}
              title="Close window"
            >
              <Icon name="close" size="sm" />
            </IconButton>
          </>
        )}
      </div>
    </header>
  )
}
