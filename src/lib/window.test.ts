import { afterEach, expect, test, vi } from 'vitest'
import {
  hasWindowChrome,
  minimiseWindow,
  quitWindow,
  toggleMaximiseWindow,
  windowIsMaximised,
} from './window'

// The module the shell serves at /wails/runtime.js. Hoisted by Vitest above the imports.
const runtime = vi.hoisted(() => ({
  Window: {
    Minimise: vi.fn(),
    ToggleMaximise: vi.fn(),
    IsMaximised: vi.fn(),
  },
  Application: { Quit: vi.fn() },
}))
vi.mock('/wails/runtime.js', () => runtime)

afterEach(() => {
  delete (window as { _wails?: unknown })._wails
  vi.clearAllMocks()
})

test('no runtime means no window chrome, and every command is a no-op', async () => {
  // The hosted site and the --serve browser surface. Nothing here holds state to
  // revert or writes anything, so with no window there is nothing to report and
  // nothing to retry — these must not throw into the render that called them.
  expect(hasWindowChrome()).toBe(false)
  expect(() => {
    minimiseWindow()
    toggleMaximiseWindow()
    quitWindow()
  }).not.toThrow()
  expect(await windowIsMaximised()).toBe(false)
  expect(runtime.Window.Minimise).not.toHaveBeenCalled()
})

test('the injected core is the whole of the check', async () => {
  ;(window as { _wails?: unknown })._wails = {}
  runtime.Window.IsMaximised.mockResolvedValue(true)

  // Wails injects this into the webview independently of any Go bindings, which is
  // what lets app.go keep binding no methods at all: nothing here is an *application*
  // method, so the HTTP API stays the one JS↔Go surface.
  expect(hasWindowChrome()).toBe(true)
  expect(await windowIsMaximised()).toBe(true)
})

test('a runtime that rejects is not a maximised window', async () => {
  // Belt to the braces: the controls are not rendered without hasWindowChrome(), but a
  // rejected probe must resolve to an answer rather than surface as an unhandled
  // rejection in a component that only wanted to pick a glyph.
  ;(window as { _wails?: unknown })._wails = {}
  runtime.Window.IsMaximised.mockRejectedValue(new Error('no window'))
  expect(await windowIsMaximised()).toBe(false)
})
