import index from '../generated/index.json'

/*
 * What the home page and the download page say that is not layout: where things are,
 * and the commands the editor has.
 */

const REPOSITORY = 'https://github.com/kollektiv-mc/Kommands'

/**
 * The snapshot release, the only one published so far. Every download points here until
 * Kommands has a tagged release; then these become `releases/latest/download/...`.
 */
const SNAPSHOT = `${REPOSITORY}/releases/tag/snapshot`
const SNAPSHOT_FILE = `${REPOSITORY}/releases/download/snapshot`

export const SITE = {
  repository: REPOSITORY,
  /** Konnekt's own site, which the footer names. */
  konnekt: 'https://konnekt.pages.dev',
  version: __APP_VERSION__,
  downloads: {
    windows: `${SNAPSHOT_FILE}/kommands-windows-amd64-installer.exe`,
    /** Unsigned, ad-hoc signed: docs/distribution.md § Releases (#159). */
    macos: `${SNAPSHOT_FILE}/kommands-darwin-universal.dmg`,
    /** The RPM's file name carries the build's version, so it is reached from the release. */
    linuxRpm: SNAPSHOT,
    linuxBinary: `${SNAPSHOT_FILE}/kommands-linux-amd64`,
  },
} as const

/**
 * Every command in the editor, by the name it is listed under, from the generated index.
 * Imported whole: it is 13 KB, and only the site's own chunk carries it.
 */
export const COMMANDS = Object.entries(index.commands)
  .map(([id, { label }]) => ({ id, label }))
  .sort((a, b) => a.label.replaceAll('/', '').localeCompare(b.label.replaceAll('/', '')))
