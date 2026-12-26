/**
 * The Saved commands scene: a command is saved from the editor, its tile lands first in
 * the dashboard's grid, and it is browsed, dragged into a group, and tagged.
 */
import { EASE, el, fadeIn, fastMs, find, findAll, panelMs } from '../hero/dom'
import {
  SAVED_VARIANTS,
  SCENE_COMMANDS,
  SCENE_VERSION,
  type SavedVariant,
  type SceneCommandKey,
} from '../../data/home/scenes'
import { stageWindow, type Stage } from './stage'
import { appIcon, kommandsWindow, savedTile } from './windows'

/** The editor sheet over the dimmed dashboard, with its save popover closed. */
function sheet(v: SavedVariant): HTMLElement {
  const { command } = SCENE_COMMANDS[v.add]
  const chat = 256
  return el(
    'div',
    'sc-sheet shadow-overlay',
    el(
      'div',
      'sc-sheet-head',
      el('code', '', v.generator),
      appIcon('chevronDown', 12),
      el('span', 'sc-meta', SCENE_VERSION),
      appIcon('chevronDown', 12),
      el('span', 'sc-icon sc-close', appIcon('close')),
    ),
    el(
      'div',
      'sc-output',
      el('code', '', command),
      el('span', 'sc-btn sc-save sc-hot', 'Save…'),
      el('span', 'sc-btn primary', 'Copy'),
      el(
        'div',
        'sc-pop bg-floating',
        el('span', 'sc-well sc-input'),
        el('span', 'sc-btn primary sc-go', 'Save'),
      ),
    ),
    el(
      'div',
      'sc-status',
      el('span', '', 'Ready to paste in chat'),
      el('span', '', `${command.length} of ${chat}`),
    ),
    ...v.fields.map(([label, value]) =>
      el('div', 'sc-field', el('b', '', label), el('code', '', el('span', 'fade-end', value))),
    ),
  )
}

/** Save it: name it in the popover, then close the sheet onto the dashboard. */
async function save(x: Stage, v: SavedVariant, win: HTMLElement) {
  await x.to(find(win, '.sc-save'))
  await x.click()
  const pop = find(win, '.sc-pop')
  pop.classList.add('on')
  await x.wait(fastMs())
  await x.type(find(pop, '.sc-input'), SCENE_COMMANDS[v.add].name)
  await x.to(find(pop, '.sc-go'))
  await x.click()
  pop.classList.remove('on')
  await x.to(find(win, '.sc-close'))
  await x.click()
  find(win, '.sc-sheet').classList.add('out')
  find(win, '.sc-body').classList.remove('dim')
  await x.wait(fastMs())
}

/** The new tile lands first in the grid, and the tiles it displaces slide along. */
function land(x: Stage, v: SavedVariant, win: HTMLElement) {
  const grid = find(win, '.sc-grid')
  const fresh = savedTile(v.add)
  x.slide(findAll(grid, '.sc-tile'), () => grid.prepend(fresh))
  if (!x.fast) fadeIn(fresh, 0.4 * panelMs())
  find(win, '.sc-saved-bar .sc-count').textContent = String(v.base.length + 1)
}

function browseRow(key: SceneCommandKey) {
  const s = SCENE_COMMANDS[key]
  return el(
    'div',
    'sc-browse-row sc-hot',
    el('span', 'fade-end', s.name),
    el('code', 'fade-end', s.command),
    el('span', 'sc-tags'),
    el('span', 'sc-meta', s.date),
    el('span', 'sc-icon sc-tag', appIcon('tag', 12)),
  )
}

function groupHead(name: string, count: number): HTMLElement {
  const head = el(
    'div',
    'sc-group',
    appIcon('chevronDown', 12),
    name,
    el('span', 'sc-count', String(count)),
  )
  head.dataset.group = name
  return head
}

/** The browser over the saved tiles, by group, with the new command still ungrouped. */
function browser(v: SavedVariant): HTMLElement {
  const groups = new Map<string, SceneCommandKey[]>([[v.group, []]])
  for (const k of v.base) {
    const g = SCENE_COMMANDS[k].group
    groups.set(g, [...(groups.get(g) ?? []), k])
  }
  const list = el('div', 'sc-browse-list')
  for (const g of [...groups.keys()].sort()) {
    const keys = groups.get(g) ?? []
    list.append(groupHead(g, keys.length), ...keys.map(browseRow))
  }
  const row = browseRow(v.add)
  row.classList.add('new')
  list.append(groupHead('Ungrouped', 1), row)
  const total = v.base.length + 1
  return el(
    'div',
    'sc-browser',
    el(
      'div',
      'sc-browse-bar',
      el(
        'span',
        'sc-modes',
        el('span', 'on', 'Groups'),
        el('span', '', 'Generators'),
        el('span', '', 'List'),
      ),
      el('span', 'sc-meta', `${total} of ${total}`),
    ),
    list,
  )
}

/** Drag the new row onto its group's heading, drop it there, and tag it. */
async function file(x: Stage, v: SavedVariant, win: HTMLElement) {
  const row = find(win, '.sc-browse-row.new')
  const target = find(win, `[data-group="${v.group}"]`)
  const [left, from] = x.centre(row)
  const to = x.centre(target)[1]
  await x.to([left - 100, from])
  row.classList.add('lift')
  await x.wait(fastMs())
  // The cursor's own time and curve, so the row stays under it.
  row.style.transition = x.fast ? 'none' : `transform ${1.4 * panelMs()}ms ${EASE}`
  row.style.transform = `translateY(${to - from}px)`
  target.classList.add('ring-hairline')
  await x.to([left - 100, to])

  target.classList.remove('ring-hairline')
  row.style.transition = ''
  x.slide(findAll(win, '.sc-browse-list > *'), () => {
    row.style.transform = ''
    target.after(row)
  })
  const emptied = find(win, '[data-group="Ungrouped"]')
  emptied.classList.add('gone')
  row.classList.remove('lift')
  const count = find(target, '.sc-count')
  count.textContent = String(Number(count.textContent) + 1)
  await x.wait(1.5 * panelMs())
  emptied.remove()

  await x.to(find(row, '.sc-tag'))
  await x.click()
  const tag = el('span', 'sc-chip')
  find(row, '.sc-tags').append(tag)
  if (!x.fast) fadeIn(tag)
  await x.type(tag, v.tag)
}

export async function playSaved(x: Stage, variant: number) {
  const v = SAVED_VARIANTS[variant % SAVED_VARIANTS.length]
  const dashboard = kommandsWindow({
    saved: v.base,
    linked: ['nightVision'],
    full: {
      pins: ['/give', '/effect', '/execute', '//generate'],
      recent: ['nightVision', 'dome'],
      quick: ['clear'],
    },
  })
  find(dashboard, '.sc-body').classList.add('dim')
  dashboard.append(sheet(v))
  const win = stageWindow({ left: 0, top: 0, width: 800, height: 500 }, 'front opening', dashboard)
  x.mount(win)
  await x.open(win)

  await save(x, v, win)
  land(x, v, win)
  await x.wait(2 * panelMs())

  await x.to(find(win, '.sc-browse'))
  await x.click()
  const panel = browser(v)
  find(win, '.sc-saved').append(panel)
  void panel.offsetWidth
  panel.classList.add('on')
  await x.wait(1.5 * panelMs())
  await file(x, v, win)
}
