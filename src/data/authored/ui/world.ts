import type { UiMetadata } from '../../../schema/types'

/** Commands about blocks, places, sounds and time, checked against minecraft.wiki. */
export const worldUi: Readonly<Record<string, UiMetadata>> = {
  'vanilla:clone': {
    summary: 'Copy blocks from one area to another.',
    arguments: {
      begin: { help: 'One corner of the area to copy.' },
      end: { help: 'The opposite corner of the area to copy.' },
      destination: { help: 'The lowest north-west corner of the copy.' },
      sourceDimension: { help: 'The dimension to copy from.' },
      targetDimension: { help: 'The dimension to copy to.' },
      filter: { help: 'The blocks to copy.' },
    },
    keywords: {
      from: 'Copy from another dimension.',
      to: 'Copy to another dimension.',
      replace: 'Copy every block, including air.',
      masked: 'Copy every block except air.',
      filtered: 'Copy only blocks that match.',
      normal: 'Copy only when the two areas do not overlap.',
      force: 'Copy even when the two areas overlap.',
      move: 'Replace the original blocks with air.',
    },
  },
  'vanilla:difficulty': {
    summary: 'Read or set the difficulty of the world.',
    keywords: {
      peaceful: 'No hostile mobs, and health regenerates.',
      easy: 'Hostile mobs appear and deal less damage.',
      normal: 'Hostile mobs appear and deal normal damage.',
      hard: 'Hostile mobs appear and deal more damage.',
    },
  },
  'vanilla:fill': {
    summary: 'Fill an area with a block.',
    arguments: {
      from: { help: 'One corner of the area.' },
      to: { help: 'The opposite corner of the area.' },
      block: { help: 'The block to fill the area with.' },
      filter: { help: 'The blocks to replace.' },
    },
    keywords: {
      replace: 'Replace every block, or only those that match.',
      keep: 'Fill only the air.',
      destroy: 'Break the blocks that were there, with their drops.',
      hollow: 'Fill the outer layer and turn the inside to air.',
      outline: 'Fill the outer layer and leave the inside alone.',
    },
  },
  'vanilla:fillbiome': {
    summary: 'Change the biome of an area.',
    arguments: {
      from: { help: 'One corner of the area.' },
      to: { help: 'The opposite corner of the area.' },
      biome: { help: 'The biome to fill the area with.' },
      filter: { help: 'The biome to replace.' },
    },
    keywords: {
      replace: 'Change only one biome in the area.',
    },
  },
  'vanilla:forceload': {
    summary: 'Keep chunks loaded when no player is near.',
    arguments: {
      from: { help: 'A block in the first chunk.' },
      to: { help: 'A block in the chunk at the opposite corner.' },
      pos: { help: 'A block in the chunk to check.' },
    },
    keywords: {
      add: 'Keep the chunks loaded.',
      remove: 'Stop keeping the chunks loaded.',
      all: 'Every chunk that is kept loaded in this dimension.',
      query: 'Check one chunk, or list all that are kept loaded.',
    },
  },
  'vanilla:locate': {
    summary: 'Find the nearest structure, biome or point of interest.',
    arguments: {
      biome: { help: 'The biome to find.' },
      poi: { help: 'The kind of point of interest to find.' },
      structure: { help: 'The structure to find.' },
    },
    keywords: {
      biome: 'Find the nearest biome of a kind.',
      poi: 'Find the nearest point of interest, such as a bell or a beehive.',
      structure: 'Find the nearest structure of a kind.',
    },
  },
  'vanilla:particle': {
    summary: 'Show particles.',
    arguments: {
      name: { help: 'The particle to show.' },
      pos: { help: 'Where the particles appear.' },
      delta: { help: 'How far the particles spread on each axis.' },
      speed: { help: 'How fast the particles move.' },
      count: { help: 'How many particles appear.' },
      viewers: { help: 'The players who see the particles.' },
    },
    keywords: {
      normal: 'Show the particles to players nearby.',
      force: 'Show the particles from further away and with any particle setting.',
    },
  },
  'vanilla:place': {
    summary: 'Place a feature, structure, jigsaw or template in the world.',
    arguments: {
      feature: { help: 'The feature to place.' },
      pool: { help: 'The template pool to start from.' },
      target: { help: 'The jigsaw block the first piece connects to.' },
      max_depth: { help: 'How many pieces away from the first the structure can reach.' },
      position: { help: 'Where the structure starts.' },
      structure: { help: 'The structure to place.' },
      template: { help: 'The template to place.' },
      pos: { help: 'Where it is placed.' },
      rotation: { help: 'How far the template is turned.' },
      mirror: { help: 'How the template is mirrored.' },
      integrity: { help: 'How complete the template is, where 1 is all of it.' },
      seed: { help: 'The number that decides which blocks are left out.' },
    },
    keywords: {
      feature: 'Place a feature, such as a tree or an ore vein.',
      jigsaw: 'Generate a structure from a template pool.',
      structure: 'Generate a whole structure, such as a village.',
      template: 'Place a single saved structure template.',
    },
  },
  'vanilla:playsound': {
    summary: 'Play a sound to players.',
    arguments: {
      sound: { help: 'The sound to play.' },
      targets: { help: 'The players who hear the sound.' },
      pos: { help: 'Where the sound comes from.' },
      volume: { help: 'How loud the sound is, and above 1 how far it carries.' },
      pitch: { help: 'How high and how fast the sound plays, where 1 is unchanged.' },
      minVolume: { help: 'How loud the sound is for players out of its range.' },
    },
    keywords: {
      ambient: 'Play it at the ambient volume from the sound settings.',
      block: 'Play it at the block volume from the sound settings.',
      hostile: 'Play it at the hostile creature volume from the sound settings.',
      master: 'Play it at the master volume from the sound settings.',
      music: 'Play it at the music volume from the sound settings.',
      neutral: 'Play it at the friendly creature volume from the sound settings.',
      player: 'Play it at the player volume from the sound settings.',
      record: 'Play it at the jukebox and note block volume from the sound settings.',
      voice: 'Play it at the voice volume from the sound settings.',
      weather: 'Play it at the weather volume from the sound settings.',
    },
  },
  'vanilla:setblock': {
    summary: 'Change one block.',
    arguments: {
      pos: { help: 'Where the block is.' },
      block: { help: 'The block to place.' },
    },
    keywords: {
      replace: 'Replace the block that was there without drops.',
      keep: 'Place the block only where there is air.',
      destroy: 'Break the block that was there, with its drops.',
    },
  },
  'vanilla:setworldspawn': {
    summary: 'Set where new players start in the world.',
    arguments: {
      pos: { help: 'Where players start.' },
      angle: { help: 'The direction players face when they start.' },
    },
  },
  'vanilla:spawnpoint': {
    summary: 'Set where players respawn.',
    arguments: {
      targets: { help: 'The players whose spawn point changes.' },
      pos: { help: 'Where the players respawn.' },
      angle: { help: 'The direction the players face when they respawn.' },
    },
  },
  'vanilla:stopsound': {
    summary: 'Stop sounds that are playing.',
    arguments: {
      targets: { help: 'The players for whom the sound stops.' },
      sound: { help: 'The sound to stop.' },
    },
    keywords: {
      '*': 'Stop sounds of every kind.',
      ambient: 'Stop only sounds that play at the ambient volume.',
      block: 'Stop only sounds that play at the block volume.',
      hostile: 'Stop only sounds that play at the hostile creature volume.',
      master: 'Stop only sounds that play at the master volume.',
      music: 'Stop only sounds that play at the music volume.',
      neutral: 'Stop only sounds that play at the friendly creature volume.',
      player: 'Stop only sounds that play at the player volume.',
      record: 'Stop only sounds that play at the jukebox and note block volume.',
      voice: 'Stop only sounds that play at the voice volume.',
      weather: 'Stop only sounds that play at the weather volume.',
    },
  },
  'vanilla:time': {
    summary: 'Read or change the time of day.',
    arguments: {
      'add/time': { help: 'How much time to add.' },
      time: { help: 'The time to set.' },
    },
    keywords: {
      add: 'Move the time forward.',
      set: 'Set the time of day.',
      'query/day': 'Read how many days have passed.',
      day: 'Morning, at 1000 ticks.',
      noon: 'Midday, at 6000 ticks.',
      night: 'Nightfall, at 13000 ticks.',
      midnight: 'Midnight, at 18000 ticks.',
      query: 'Read the time.',
      daytime: 'Read the time since sunrise.',
      gametime: 'Read how long the world has been running.',
    },
  },
  'vanilla:weather': {
    summary: 'Change the weather.',
    arguments: {
      duration: { help: 'How long the weather lasts.' },
    },
    keywords: {
      clear: 'End rain and thunder.',
      rain: 'Start rain, or snow in cold biomes.',
      thunder: 'Start a thunderstorm.',
    },
  },
  'vanilla:worldborder': {
    summary: 'Read or change the world border.',
    arguments: {
      'add/distance': { help: 'How many blocks to add to the width.' },
      'set/distance': { help: 'The new width, in blocks.' },
      'buffer/distance': { help: 'How many blocks past the border a player can go unharmed.' },
      distance: { help: 'How many blocks from the border the warning appears.' },
      'time/time': { help: 'How many seconds before the border arrives the warning appears.' },
      time: { help: 'How many seconds the change takes.' },
      pos: { help: 'The new middle of the border.' },
      damagePerBlock: { help: 'The damage per second for each block past the buffer.' },
    },
    keywords: {
      add: 'Make the border wider, or narrower when negative.',
      set: 'Set the width of the border.',
      get: 'Read the width of the border.',
      center: 'Move the middle of the border.',
      damage: 'Change how the border hurts players outside it.',
      amount: 'Set how much damage the border deals.',
      buffer: 'Set how far out the damage starts.',
      warning: 'Change when the screen warns of the border.',
      'warning/distance': 'Warn at a distance from the border.',
      'warning/time': 'Warn ahead of a moving border.',
    },
  },
}
