import { argumentNodesFor } from '../../../schema/addressing'
import type { CommandDefinition, UiMetadata } from '../../../schema/types'
import { dataUi } from './data'
import { executeUi } from './execute'
import { gameruleUi } from './gamerule'
import { giveUi } from './give'
import { experienceUi, playersUi } from './players'
import { scoreboardUi } from './scoreboard'
import { serverUi } from './server'
import { tellrawUi } from './tellraw'
import { worldUi } from './world'

/**
 * Presentation metadata, attached to a definition on the way to the renderer.
 *
 * Attached rather than stored: a derived definition lives in src/data/generated,
 * which is overwritten wholesale by `pnpm gen:commands` and carries a DO-NOT-EDIT
 * header. Writing labels into it would put hand-authored text in the one place that
 * cannot hold any.
 */
const UI: Readonly<Record<string, UiMetadata | ((d: CommandDefinition) => UiMetadata)>> = {
  ...dataUi,
  ...gameruleUi,
  ...playersUi,
  ...scoreboardUi,
  ...serverUi,
  ...worldUi,
  'vanilla:execute': executeUi,
  'vanilla:experience': ({ root }) =>
    experienceUi(argumentNodesFor(root, 'targets').length > 0 ? 'targets' : 'target'),
  'vanilla:give': giveUi,
  'vanilla:tellraw': tellrawUi,
}

/**
 * The definition with its authored presentation, or unchanged if it has none.
 *
 * A definition that already carries `ui` keeps it. Only *derived* definitions need
 * this map — an authored one can simply hold its own metadata, since it is not the
 * file `pnpm gen:commands` overwrites — and an entry added here for one of those would
 * otherwise replace the labels sitting beside it in its own source.
 */
export function withUi(definition: CommandDefinition): CommandDefinition {
  if (definition.ui) return definition
  const ui = UI[definition.id]
  if (!ui) return definition
  return { ...definition, ui: typeof ui === 'function' ? ui(definition) : ui }
}
