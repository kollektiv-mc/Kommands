import type { UiMetadata } from '../../../schema/types'

/** Commands about players and entities, checked against minecraft.wiki. */
export const playersUi: Readonly<Record<string, UiMetadata>> = {
  'vanilla:advancement': {
    summary: 'Give advancements to players or take them away.',
    arguments: {
      targets: { help: 'The players whose advancements change.' },
      'only/advancement': { help: 'The advancement to change.' },
      'from/advancement': { help: 'The advancement to start from.' },
      'through/advancement': { help: 'The advancement in the middle of the branch.' },
      'until/advancement': { help: 'The advancement to stop at.' },
      criterion: { help: 'The single criterion of the advancement to change.' },
    },
    keywords: {
      grant: 'Give the advancements.',
      revoke: 'Take the advancements away.',
      everything: 'Every advancement there is.',
      only: 'A single advancement, or one criterion of it.',
      from: 'An advancement and everything that follows from it.',
      through: 'An advancement with everything before and after it.',
      until: 'An advancement and everything that leads up to it.',
    },
  },
  'vanilla:attribute': {
    summary: 'Read or change an attribute of an entity, such as its maximum health.',
    arguments: {
      target: { help: 'The entity whose attribute is read or changed.' },
      attribute: { help: 'The attribute to read or change.' },
      scale: { help: 'What the value read is multiplied by.' },
      id: { help: 'The name that identifies the modifier.' },
      'add/value': { help: 'The amount the modifier changes the attribute by.' },
      value: { help: 'The new base value.' },
    },
    keywords: {
      'base/get': 'Read the base value.',
      'value/get': 'Read the amount of the modifier.',
      get: 'Read the value with every modifier applied.',
      base: 'The value before any modifier is applied.',
      set: 'Set the base value.',
      reset: "Return the base value to the entity's default.",
      modifier: 'A named change on top of the base value.',
      add: 'Add a modifier.',
      remove: 'Remove a modifier.',
      value: 'The amount of one modifier.',
      add_value: 'Add the amount to the base value.',
      add_multiplied_base: 'Add the base value multiplied by the amount.',
      add_multiplied_total: 'Multiply the total by one plus the amount.',
    },
  },
  'vanilla:clear': {
    summary: 'Remove items from the inventories of players.',
    arguments: {
      targets: { help: 'The players whose items are removed.' },
      item: { help: 'The item to remove, or every item when left empty.' },
      maxCount: { help: 'The most items to remove, where 0 only counts them.' },
    },
  },
  'vanilla:damage': {
    summary: 'Deal damage to an entity.',
    arguments: {
      target: { help: 'The entity that takes the damage.' },
      amount: { help: 'How much damage is dealt.' },
      damageType: {
        help: 'The kind of damage, which sets the death message and what protects against it.',
      },
      location: { help: 'Where the damage comes from.' },
      entity: { help: 'The entity that deals the damage.' },
      cause: { help: 'The entity behind the damage, such as the skeleton that shot an arrow.' },
    },
    keywords: {
      at: 'Give the damage a position it comes from.',
      by: 'Give the damage an entity that deals it.',
      from: 'Name the entity behind the one that deals it.',
    },
  },
  'vanilla:effect': {
    summary: 'Give status effects to entities or remove them.',
    arguments: {
      'clear/targets': { help: 'Who loses the effect.' },
      targets: { help: 'Who gets the effect.' },
      'clear/effect': { help: 'The effect to remove, or every effect when left empty.' },
      effect: { help: 'The effect to give.' },
      seconds: { help: 'How long the effect lasts, in seconds.' },
      amplifier: { help: 'The levels added on top of the first, where 0 is level I.' },
      hideParticles: { help: "Whether the effect's particles are hidden." },
    },
    keywords: {
      give: 'Give an effect.',
      clear: 'Remove effects.',
      infinite: 'Make the effect last until it is removed.',
    },
  },
  'vanilla:enchant': {
    summary: 'Enchant the item an entity is holding.',
    arguments: {
      targets: { help: 'The entities whose held item is enchanted.' },
      enchantment: { help: 'The enchantment to add.' },
      level: { help: 'The level of the enchantment.' },
    },
  },
  'vanilla:gamemode': {
    summary: 'Change the game mode of players.',
    arguments: {
      gamemode: { help: 'The game mode to change to.' },
      target: { help: 'The players whose game mode changes.' },
    },
  },
  'vanilla:kill': {
    summary: 'Kill entities.',
    arguments: {
      targets: { help: 'The entities to kill.' },
    },
  },
  'vanilla:me': {
    summary: 'Show an action in chat in the third person, after your name.',
    arguments: {
      action: { help: 'The text that follows your name.' },
    },
  },
  'vanilla:msg': {
    summary: 'Send a private message to players.',
    arguments: {
      targets: { help: 'Who receives the message.' },
      message: { help: 'The text to send.' },
    },
  },
  'vanilla:recipe': {
    summary: 'Unlock or lock recipes in the recipe book of players.',
    arguments: {
      targets: { help: 'The players whose recipes change.' },
      recipe: { help: 'The recipe to unlock or lock.' },
    },
    keywords: {
      give: 'Unlock recipes.',
      take: 'Lock recipes.',
      '*': 'Every recipe there is.',
    },
  },
  'vanilla:ride': {
    summary: 'Make an entity ride another, or get off.',
    arguments: {
      target: { help: 'The entity that rides.' },
      vehicle: { help: 'The entity that is ridden.' },
    },
    keywords: {
      mount: 'Start riding an entity.',
      dismount: 'Stop riding.',
    },
  },
  'vanilla:rotate': {
    summary: 'Turn an entity.',
    arguments: {
      target: { help: 'The entity to turn.' },
      facingEntity: { help: 'The entity to look at.' },
      facingAnchor: { help: 'Whether to look at its eyes or its feet.' },
      facingLocation: { help: 'The position to look at.' },
      rotation: { help: 'The horizontal and vertical angle to turn to.' },
    },
    keywords: {
      facing: 'Turn toward something.',
      entity: 'Turn toward an entity.',
    },
  },
  'vanilla:say': {
    summary: 'Send a message to everyone in chat.',
    arguments: {
      message: { help: 'The text to send.' },
    },
  },
  'vanilla:spectate': {
    summary: 'Make a player in Spectator mode view the world through an entity.',
    arguments: {
      target: { help: 'The entity to spectate.' },
      player: { help: 'The player who spectates.' },
    },
  },
  'vanilla:spreadplayers': {
    summary: 'Teleport entities to random places on the surface around a point.',
    arguments: {
      center: { help: 'The middle of the area.' },
      spreadDistance: { help: 'The least distance between two entities or teams.' },
      maxRange: { help: 'How far from the middle they can land on each axis.' },
      maxHeight: { help: 'The highest position they can land on.' },
      respectTeams: { help: 'Whether members of a team stay together.' },
      targets: { help: 'The entities to spread.' },
    },
    keywords: {
      under: 'Set a height they have to land below.',
    },
  },
  'vanilla:summon': {
    summary: 'Summon an entity.',
    arguments: {
      entity: { help: 'The entity to summon.' },
      pos: { help: 'Where the entity appears.' },
      nbt: { help: 'Extra data the entity starts with.' },
    },
  },
  'vanilla:teammsg': {
    summary: 'Send a message to your own team.',
    arguments: {
      message: { help: 'The text to send.' },
    },
  },
  'vanilla:teleport': {
    summary: 'Move entities to a position or to another entity.',
    arguments: {
      targets: { help: 'The entities to move.' },
      destination: { help: 'The entity to move to.' },
      location: { help: 'The position to move to.' },
      rotation: { help: 'The horizontal and vertical angle they face on arrival.' },
      facingEntity: { help: 'The entity they look at on arrival.' },
      facingAnchor: { help: 'Whether they look at its eyes or its feet.' },
      facingLocation: { help: 'The position they look at on arrival.' },
    },
    keywords: {
      facing: 'Set what they look at on arrival.',
      entity: 'Look at an entity on arrival.',
    },
  },
  'vanilla:title': {
    summary: 'Show large text on the screens of players.',
    arguments: {
      targets: { help: 'The players who see the text.' },
      title: { help: 'The text to show.' },
      fadeIn: { help: 'How long the text takes to appear.' },
      stay: { help: 'How long the text stays.' },
      fadeOut: { help: 'How long the text takes to disappear.' },
    },
    keywords: {
      'title/title': 'Show large text in the middle of the screen.',
      subtitle: 'Set the smaller text under the next title.',
      actionbar: 'Show text above the hotbar.',
      times: 'Set how long titles take to appear, stay and disappear.',
      clear: 'Remove the title on screen.',
      reset: 'Remove the title and return the times to their defaults.',
    },
  },
}

/** `/experience`, whose argument for the players has a different name per version. */
export const experienceUi = (players: 'target' | 'targets'): UiMetadata => ({
  summary: 'Add, set or read the experience of players.',
  arguments: {
    [`query/${players}`]: { help: 'The player whose experience is read.' },
    [players]: { help: 'The players whose experience changes.' },
    'set/amount': { help: 'The new amount of experience.' },
    amount: { help: 'How much experience to add, or take away when negative.' },
  },
  keywords: {
    add: 'Add experience to what the players have.',
    set: 'Replace the experience the players have.',
    query: 'Read how much experience a player has.',
    levels: 'Count in whole levels.',
    points: 'Count in experience points.',
  },
})
