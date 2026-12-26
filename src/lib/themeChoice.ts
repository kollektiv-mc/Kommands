import { readTheme, writeTheme } from '../storage/preferences'
import { applyTheme, type Theme } from './theme'

/**
 * The theme to open with: what was chosen last, else dark.
 *
 * Not the OS preference. `prefers-color-scheme` would be the right default for a site
 * with no opinion, and this app has one — it is dark-first by design language, and its
 * light theme is the alternative rather than the peer. Reading the OS here would put
 * half of all first-time visitors in the mode the design was not drawn for.
 */
export function initialTheme(): Theme {
  return readTheme() ?? 'dark'
}

/** Set the theme and remember it. The pair is always done together; this is the pair. */
export function chooseTheme(theme: Theme): void {
  applyTheme(theme)
  writeTheme(theme)
}
