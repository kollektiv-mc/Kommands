import type { VersionDefinition } from './types'

/**
 * Java Edition 1.21.4.
 *
 * Writes everything exactly as 1.21.1 does: the attribute rename at 1.21.2 is a
 * registry change, so this version flips no trait. What differs is which ids and
 * commands exist (bare attribute ids, `/rotate`), all of it in the generated data.
 * See docs/minecraft-versions.md § Registry drift.
 */
export const v1_21_4: VersionDefinition = {
  id: '1.21.4',
  mcmetaTag: '1.21.4-summary',
  traits: {
    itemFormat: 'components',
    enchantmentsShape: 'levels-wrapper',
    textComponentFormat: 'json-string',
  },
}
