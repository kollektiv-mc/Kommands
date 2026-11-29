import type { SavedCommand, StructureState } from '../../schema/saved'
import { findVersion } from '../../data/versions'

/** What the structural verdict says about a tile. The editor says it in full on open. */
const STRUCTURE_NOTE = {
  verified: null,
  stale: 'Saved against an older shape of this command: opens empty',
  'unknown-command': 'The command this was built for is not in this build',
  unverified: 'Saved before Kommands recorded command shapes: opens empty',
} as const

/**
 * Why a saved command will not reopen as saved, or null when it will.
 *
 * A saved command opens in the version it was saved for, so `structure` is judged
 * against that version's fingerprints and the only version note is a version this build
 * does not have. `structure` is undefined while the index loads, which is the one case
 * with nothing to say yet.
 */
export function tileNote(saved: SavedCommand, structure: StructureState | undefined) {
  if (!findVersion(saved.version)) return 'Authored for a version this build does not know'
  return structure ? STRUCTURE_NOTE[structure] : null
}
