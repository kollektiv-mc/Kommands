/**
 * The two app windows the scenes stage: Kommands' dashboard and Konnekt's.
 *
 * Both are pictures of the apps rather than the apps, built from the same tokens so a
 * theme carries them, and laid out in the stage's fixed logical pixels.
 */
import { el, icon, shape, stroke } from '../hero/dom'
import { PATHS, type IconName } from '../icons'
import {
  CONSOLE_LOG,
  KONNEKT_COMMANDS,
  PLAYERS,
  SCENE_COMMANDS,
  SCENE_VERSION,
  SERVERS,
  type ConsoleLine,
  type KonnektLayout,
  type SceneCommandKey,
} from '../../data/home/scenes'
import { currentTheme } from '../theme'

const text = (className: string, value: string) => el('span', className, value)

/** One of the app's icons (`components/ui/Icon.tsx`), for a window built outside React. */
export const appIcon = (name: IconName, size = 14) =>
  icon(size, '0 0 24 24', (s) =>
    shape(s, 'path', {
      d: PATHS[name],
      ...stroke(String((1.25 * 24) / size)),
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  )

const iconButton = (name: IconName, className = '') =>
  el('span', `sc-icon ${className}`, appIcon(name))

// ── Kommands ────────────────────────────────────────────────────────────────

/** A saved command's tile: its name and marks, the command, its date and version. */
export function savedTile(key: SceneCommandKey, linked = false): HTMLElement {
  const s = SCENE_COMMANDS[key]
  const tile = el(
    'div',
    linked ? 'sc-tile sc-hot linked' : 'sc-tile sc-hot',
    el('div', 'sc-tile-head', text('fade-end', s.name), el('span', 'sc-mark', appIcon('link', 12))),
    el('code', '', s.command),
    el(
      'div',
      'sc-tile-foot',
      text('', s.date),
      text('sc-version', SCENE_VERSION),
      el(
        'span',
        'sc-tools',
        iconButton('trash'),
        iconButton('link', 'sc-link'),
        iconButton('pin'),
        iconButton('pencil'),
      ),
    ),
  )
  tile.dataset.key = key
  return tile
}

/** A row in one of the dashboard's side lists. */
export function listRow(key: SceneCommandKey): HTMLElement {
  const s = SCENE_COMMANDS[key]
  return el('div', 'sc-row', text('fade-end', s.name), el('code', 'fade-end', s.command))
}

function listPanel(title: string, keys: SceneCommandKey[]) {
  const head = el('div', 'sc-head', title, text('sc-count', String(keys.length)))
  return el('div', 'sc-panel', head, ...keys.map(listRow))
}

export interface KommandsOptions {
  saved: SceneCommandKey[]
  linked: SceneCommandKey[]
  /** The dashboard's other panels, left out of the small window beside Konnekt. */
  full?: { pins: string[]; recent: SceneCommandKey[]; quick: SceneCommandKey[] }
}

/** Kommands' dashboard: pinned generators, the saved commands, and the side lists. */
export function kommandsWindow({ saved, linked, full }: KommandsOptions): HTMLElement {
  const main = el('div', 'sc-main')
  if (full) main.append(el('div', 'sc-pins', ...full.pins.map((p) => el('code', '', p))))
  main.append(
    el(
      'div',
      'sc-saved-bar',
      'Saved commands',
      text('sc-count', String(saved.length)),
      text('sc-well', 'Search'),
      text('sc-btn sc-browse sc-hot', 'Browse'),
    ),
    el(
      'div',
      'sc-saved',
      el('div', 'sc-grid', ...saved.map((key) => savedTile(key, linked.includes(key)))),
    ),
  )
  const side = el('div', 'sc-side')
  if (full) side.append(listPanel('Recent', full.recent), listPanel('Quick', full.quick))
  const linkedPanel = listPanel('Linked to Konnekt', linked)
  linkedPanel.classList.add('sc-linked')
  side.append(linkedPanel)
  return el(
    'div',
    full ? 'sc-km' : 'sc-km small',
    el(
      'div',
      'sc-top',
      text('sc-name', 'Kommands'),
      text('sc-btn primary', 'New command'),
      iconButton('settings'),
    ),
    el('div', 'sc-body', main, side),
  )
}

// ── Konnekt ─────────────────────────────────────────────────────────────────

const LAYOUTS: Record<KonnektLayout, { areas: string; rows: string; cols: string }> = {
  console: { areas: "'con cmd' 'con pl'", rows: '1.3fr 1fr', cols: '1.35fr 1fr' },
  overview: { areas: "'ov cmd' 'con cmd'", rows: 'auto 1fr', cols: '1.35fr 1fr' },
  split: { areas: "'cmd con' 'pf con'", rows: '1.3fr 1fr', cols: '1fr 1.35fr' },
  scheduler: { areas: "'sch' 'con'", rows: '1.25fr 1fr', cols: '1fr' },
}

const tile = (title: string, meta: string, ...body: HTMLElement[]) =>
  el('div', 'sc-panel', el('div', 'sc-head', title, text('sc-meta', meta)), ...body)

export const consoleLine = ([tone, line]: ConsoleLine): HTMLElement =>
  text(`fade-end ${tone}`, line)

/** A command on Konnekt's Commands tile: its name, and the text it sends. */
export const commandRow = (name: string, command: string): HTMLElement =>
  el('div', 'kn-row sc-hot', text('', name), el('code', 'fade-end', command))

/** A command linked from Kommands, as Konnekt lists it. */
export function linkedRow(key: SceneCommandKey): HTMLElement {
  const s = SCENE_COMMANDS[key]
  return commandRow(s.name, s.command.slice(1))
}

const perfChart = () =>
  icon(200, '0 0 200 60', (s) => {
    s.setAttribute('preserveAspectRatio', 'none')
    const line = { ...stroke('1.5'), 'vector-effect': 'non-scaling-stroke' }
    shape(s, 'path', { d: 'M0 9 34 8 68 9 100 10 134 9 160 9 170 22 180 10 200 9', ...line })
    shape(s, 'path', { d: 'M0 52 26 49 54 48 80 43 106 45 134 36 160 39 180 28 200 31', ...line })
  })

const figure = (value: string, label: string) =>
  el('div', 'kn-figure', text('', value), text('sc-meta', label))

const KONNEKT_TILES: Record<string, (linked: SceneCommandKey[]) => HTMLElement> = {
  con: () =>
    tile(
      'Console',
      'All lines',
      el('div', 'kn-log', el('div', 'kn-console', ...CONSOLE_LOG.map(consoleLine))),
      text('sc-well', 'Command'),
    ),
  cmd: (linked) =>
    tile(
      'Commands',
      String(KONNEKT_COMMANDS.length + linked.length),
      el(
        'div',
        'kn-cmds',
        ...KONNEKT_COMMANDS.map(([name, command]) => commandRow(name, command)),
        ...linked.map(linkedRow),
      ),
    ),
  pl: () =>
    tile(
      'Players',
      `${PLAYERS.length} of 20`,
      ...PLAYERS.map(([name, time]) =>
        el('div', 'kn-player', text('', name), text('sc-meta', time)),
      ),
    ),
  ov: () =>
    tile(
      'Overview',
      'Running, 3 h 12 min',
      el(
        'div',
        'kn-figures',
        figure('19.8', 'TPS'),
        figure('31%', 'CPU'),
        figure('4.3 GB', 'Memory'),
      ),
    ),
  pf: () =>
    tile(
      'Performance',
      '1 h',
      el('div', 'kn-legend', text('', 'TPS 19.8'), text('', 'CPU 31%')),
      el('div', 'kn-perf', perfChart()),
    ),
  sch: () =>
    tile(
      'Daybreak',
      'Every day at 06:00',
      el(
        'div',
        'kn-steps',
        el('div', 'kn-step', text('sc-meta', 'When'), text('', '06:00')),
        el(
          'div',
          'kn-step',
          text('sc-meta', 'Step 1'),
          text('', 'Send command'),
          el(
            'div',
            'kn-field sc-hot',
            text('fade-end', 'Choose a command'),
            appIcon('chevronDown'),
          ),
          el('div', 'kn-menu'),
        ),
        el('div', 'kn-switch', el('i', ''), text('', 'Off')),
      ),
    ),
}

/** Konnekt: its server tabs, and the tile grid in one of its layouts. */
export function konnektWindow(
  layout: KonnektLayout,
  server: string,
  linked: SceneCommandKey[],
): HTMLElement {
  const l = LAYOUTS[layout]
  const grid = el('div', 'kn-grid')
  for (const area of new Set(l.areas.match(/[a-z]+/g))) {
    const panel = KONNEKT_TILES[area]?.(linked)
    if (!panel) continue
    panel.classList.add(`kn-${area}`)
    panel.style.gridArea = area
    grid.append(panel)
  }
  grid.style.gridTemplateAreas = l.areas
  grid.style.gridTemplateRows = l.rows
  grid.style.gridTemplateColumns = l.cols

  const kn = el(
    'div',
    'kn',
    el(
      'div',
      'sc-top',
      text('sc-name', 'Konnekt'),
      ...SERVERS.map((s) => text(s === server ? 'kn-server on' : 'kn-server', s)),
      text('sc-btn', 'Stop'),
      text('sc-btn', 'Restart'),
    ),
    grid,
  )
  // Konnekt wears its own default theme, not the page's: the shared tokens with no skin
  // and its green accent. The outer element takes the dark defaults, accent included,
  // and the window itself the page's theme, which in light leaves that accent as
  // Konnekt's own light theme does (the token source gives the accent no light value).
  kn.dataset.theme = currentTheme()
  const skin = el('div', 'kn-skin', kn)
  skin.dataset.theme = 'dark'
  return skin
}
