import type { VersionDefinition } from './types'
import { v1_21_1 } from './1.21.1'
import { v1_21_4 } from './1.21.4'

export type { VersionDefinition, VersionTraits, SerializeContext, RegistryLookup } from './types'

/**
 * Every version this build can target, oldest first. Adding one is a data change.
 *
 * The order is what a required-version label reads (`requiredRange`), so a new version
 * goes in its place in the list rather than at the end.
 */
export const VERSIONS: readonly VersionDefinition[] = [v1_21_1, v1_21_4]

export const DEFAULT_VERSION_ID = v1_21_1.id

export function findVersion(id: string): VersionDefinition | undefined {
  return VERSIONS.find((v) => v.id === id)
}

/**
 * The versions a command needs, as a short label: `≥ 1.21.4`, `≤ 1.21.1`, `1.21.2 – 1.21.4`.
 *
 * Read from positions in `VERSIONS` rather than from the ids, so nothing here compares
 * version numbers. The bounds are the versions this build supports: a command added in
 * 1.21.2 reads `≥ 1.21.4` while 1.21.4 is the first supported version that has it.
 */
export function requiredRange(available: readonly string[]): string {
  const positions = VERSIONS.flatMap((v, i) => (available.includes(v.id) ? [i] : []))
  if (positions.length === 0) return 'no supported version'
  const first = positions[0]!
  const last = positions[positions.length - 1]!
  if (last - first + 1 !== positions.length) {
    return positions.map((i) => VERSIONS[i]!.id).join(', ')
  }
  const low = VERSIONS[first]!.id
  const high = VERSIONS[last]!.id
  if (first === 0 && last === VERSIONS.length - 1) return 'every version'
  if (last === VERSIONS.length - 1) return `≥ ${low}`
  if (first === 0) return `≤ ${high}`
  return low === high ? low : `${low} – ${high}`
}
