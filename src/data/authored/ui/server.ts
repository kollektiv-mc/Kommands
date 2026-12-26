import type { UiMetadata } from '../../../schema/types'

/** Commands about running a server, checked against minecraft.wiki. */
export const serverUi: Readonly<Record<string, UiMetadata>> = {
  'vanilla:ban': {
    summary: 'Ban players from the server.',
    arguments: {
      targets: { help: 'The players to ban.' },
      reason: { help: 'The reason shown to the players.' },
    },
  },
  'vanilla:ban-ip': {
    summary: 'Ban an IP address from the server.',
    arguments: {
      target: { help: 'The IP address, or a player who is online.' },
      reason: { help: 'The reason shown to the players.' },
    },
  },
  'vanilla:banlist': {
    summary: 'List who is banned from the server.',
    keywords: {
      ips: 'List banned IP addresses.',
      players: 'List banned players.',
    },
  },
  'vanilla:datapack': {
    summary: 'List data packs and turn them on or off.',
    arguments: {
      'disable/name': { help: 'The data pack to turn off.' },
      name: { help: 'The data pack to turn on.' },
      existing: { help: 'The data pack it is placed next to.' },
    },
    keywords: {
      disable: 'Turn a data pack off.',
      enable: 'Turn a data pack on.',
      list: 'List the data packs.',
      after: 'Load it after another data pack.',
      before: 'Load it before another data pack.',
      first: 'Load it before all others.',
      last: 'Load it after all others.',
      available: 'List only data packs that are off.',
      enabled: 'List only data packs that are on.',
    },
  },
  'vanilla:debug': {
    summary: 'Record what the game spends its time on.',
    arguments: {
      name: { help: 'The function to trace.' },
    },
    keywords: {
      start: 'Start recording.',
      stop: 'Stop recording and show the result.',
      function: 'Run a function and record each step it takes.',
    },
  },
  'vanilla:defaultgamemode': {
    summary: 'Set the game mode new players start in.',
    arguments: {
      gamemode: { help: 'The game mode new players start in.' },
    },
  },
  'vanilla:deop': {
    summary: 'Take operator status away from players.',
    arguments: {
      targets: { help: 'The players who lose operator status.' },
    },
  },
  'vanilla:help': {
    summary: 'List commands, or show how one is written.',
    arguments: {
      command: { help: 'The command to look up.' },
    },
  },
  'vanilla:jfr': {
    summary: 'Profile the game with Java Flight Recorder.',
    keywords: {
      start: 'Start profiling.',
      stop: 'Stop profiling and save the recording.',
    },
  },
  'vanilla:kick': {
    summary: 'Disconnect players from the server.',
    arguments: {
      targets: { help: 'The players to disconnect.' },
      reason: { help: 'The reason shown to the players.' },
    },
  },
  'vanilla:list': {
    summary: 'List the players on the server.',
    keywords: {
      uuids: 'Show the UUID of each player as well.',
    },
  },
  'vanilla:op': {
    summary: 'Give players operator status.',
    arguments: {
      targets: { help: 'The players who get operator status.' },
    },
  },
  'vanilla:pardon': {
    summary: 'Unban players.',
    arguments: {
      targets: { help: 'The players to unban.' },
    },
  },
  'vanilla:pardon-ip': {
    summary: 'Unban an IP address.',
    arguments: {
      target: { help: 'The IP address to unban.' },
    },
  },
  'vanilla:perf': {
    summary: 'Record performance measurements of the server.',
    keywords: {
      start: 'Start recording.',
      stop: 'Stop recording and save the result.',
    },
  },
  'vanilla:publish': {
    summary: 'Open a singleplayer world to the local network.',
    arguments: {
      allowCommands: { help: 'Whether players who join can use commands.' },
      gamemode: { help: 'The game mode of players who join.' },
      port: { help: 'The network port the world is opened on.' },
    },
  },
  'vanilla:reload': {
    summary: 'Reload the data packs of the world.',
  },
  'vanilla:save-all': {
    summary: 'Save the world to disk.',
    keywords: {
      flush: 'Save every chunk right away.',
    },
  },
  'vanilla:save-off': {
    summary: 'Turn automatic saving off.',
  },
  'vanilla:save-on': {
    summary: 'Turn automatic saving on.',
  },
  'vanilla:seed': {
    summary: 'Show the seed of the world.',
  },
  'vanilla:setidletimeout': {
    summary: 'Set how long players can be idle before they are kicked.',
    arguments: {
      minutes: { help: 'How many minutes a player can be idle.' },
    },
  },
  'vanilla:stop': {
    summary: 'Save the world and shut the server down.',
  },
  'vanilla:tick': {
    summary: 'Change how fast the game runs, or pause it.',
    arguments: {
      rate: { help: 'How many ticks run per second, where 20 is normal.' },
      'sprint/time': { help: 'How much game time to run through.' },
      time: { help: 'How much game time to step forward.' },
    },
    keywords: {
      freeze: 'Pause everything except players.',
      unfreeze: 'Let the game run again.',
      query: 'Show the current tick rate.',
      rate: 'Set how many ticks run per second.',
      sprint: 'Run the game as fast as the server can.',
      step: 'Run a frozen game forward and pause again.',
      'sprint/stop': 'End the sprint.',
      'step/stop': 'End the step.',
    },
  },
  'vanilla:transfer': {
    summary: 'Send players to another server.',
    arguments: {
      hostname: { help: 'The address of the server.' },
      port: { help: 'The network port of the server.' },
      players: { help: 'The players to send.' },
    },
  },
  'vanilla:whitelist': {
    summary: 'Manage who can join the server.',
    arguments: {
      'add/targets': { help: 'The players to add.' },
      targets: { help: 'The players to remove.' },
    },
    keywords: {
      add: 'Add players to the whitelist.',
      list: 'List the players on the whitelist.',
      off: 'Let anyone join.',
      on: 'Let only players on the whitelist join.',
      reload: 'Read the whitelist from its file again.',
      remove: 'Remove players from the whitelist.',
    },
  },
}
