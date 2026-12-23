/**
 * The window, for the one surface that has one.
 *
 * Wails v3 injects a small core into the webview as `window._wails` and serves the rest of
 * its runtime as an ES module at `/wails/runtime.js`, independently of any Go bindings — which matters here, because `app.go` deliberately binds **no** methods
 * to the frontend: the JS↔Go surface is the HTTP API, so that the webview and the
 * `--serve` browser surface cannot drift apart. Window controls are the one thing that
 * cannot go through it. There is no window on the other side of an HTTP request, and a
 * `POST /api/window/minimise` would be an API call whose only correct implementation
 * on the browser surface is to fail.
 *
 * So this module loads `/wails/runtime.js` directly and needs no generated bindings, and
 * `app.go`'s rule survives intact: nothing here is an *application* method.
 *
 * **This asks a presentation question, and that is allowed.** `distribution.md` § One
 * install, two surfaces forbids answering "can this session link?" by presentation —
 * a user-agent sniff or a check for something the webview injects gets the local-webapp
 * surface wrong, which is why `storageKind()` probes for the backend instead. The
 * question here is the opposite kind: "is this app drawing its own window chrome?" is
 * *about* the presentation, and the browser surface is genuinely a different answer —
 * a tab has no window to minimise, and offering a control that cannot work is the
 * failure that rule exists to prevent. The two must not be confused: a standalone
 * session served to a browser saves and links exactly as/** The subset of Wails' runtime module this app uses. */
interface WailsRuntime {
  Window: {
    Minimise: () => Promise<void>
    ToggleMaximise: () => Promise<void>
    IsMaximised: () => Promise<boolean>
  }
  Application: { Quit: () => Promise<void> }
}

// Served by the shell's asset server, never by Vite, so the import must not be bundled.
const RUNTIME_URL = '/wails/runtime.js'

let loaded: Promise<WailsRuntime> | undefined

function runtime(): Promise<WailsRuntime> | undefined {
  if (!hasWindowChrome()) return undefined
  loaded ??= import(/* @vite-ignore */ RUNTIME_URL) as Promise<WailsRuntime>
  return loaded
}

/**
 * Load the runtime at startup on the desktop surface.
 *
 * The module does more than answer calls: importing it arms `--wails-draggable`, which
 * the frameless title bar needs before the first press, not after the first button.
 */
export function loadWindowRuntime(): void {
  void runtime()?.catch((error: unknown) => {
    console.error('wails runtime failed to load', error)
  })
}

/**
 * Whether this surface draws its own window chrome.
 *
 * False on the hosted site and on the standalone build's `--serve` browser surface,
 * true in the Wails webview. Read once per render rather than cached in a module
 * variable: it is a property of the page, so there is no probe to save, and a cached
 * `false` captured before the runtime attached would be a startup race with no upside.
 */
export function hasWindowChrome(): boolean {
  return (window as { _wails?: unknown })._wails !== undefined
}

/**
 * Run a window command, tolerating there being no window.
 *
 * These hold no state to revert and write nothing, so with no runtime attached there
 * is nothing to report and nothing to retry — a browser tab has no window to minimise.
 * The controls that call these are not rendered without `hasWindowChrome()` anyway;
 * this is the belt to that's braces, and it keeps the jsdom tests honest.
 */
export function minimiseWindow(): void {
  void runtime()?.then((r) => r.Window.Minimise())
}

export function toggleMaximiseWindow(): void {
  void runtime()?.then((r) => r.Window.ToggleMaximise())
}

/**
 * Quit, not a window close.
 *
 * Wails runs the application's `OnShutdown` hooks on `Quit`, which is where a shutdown
 * hook would live if this app grew one. Konnekt (on v2, as `OnBeforeClose`) already
 * relies on that to stop its scheduler and its running server; this app has nothing to stop today, and using the same call
 * means it will not have to be found and changed on the day it does.
 */
export function quitWindow(): void {
  void runtime()?.then((r) => r.Application.Quit())
}

/** Whether the window is maximised. `false` where there is no window to ask about. */
export async function windowIsMaximised(): Promise<boolean> {
  try {
    const r = await runtime()
    return (await r?.Window.IsMaximised()) ?? false
  } catch {
    return false
  }
}
