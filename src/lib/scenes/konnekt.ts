/**
 * The Konnekt scene: a saved command is linked in Kommands, lands in Konnekt, and is
 * run there, from its Commands tile or as a step of a schedule. The console answers in
 * the game's own words.
 */
import { fadeIn, fastMs, find, panelMs } from '../hero/dom'
import {
  KONNEKT_COMMANDS,
  KONNEKT_VARIANTS,
  SCENE_COMMANDS,
  type SceneCommandKey,
} from '../../data/home/scenes'
import { stageWindow, type Stage } from './stage'
import {
  commandRow,
  consoleLine,
  kommandsWindow,
  konnektWindow,
  linkedRow,
  listRow,
} from './windows'

/** In the schedule: choose the linked command as its step, then switch it on. */
async function schedule(x: Stage, pick: SceneCommandKey, linked: SceneCommandKey[]) {
  const tile = find(x.root, '.kn-sch')
  const field = find(tile, '.kn-field')
  const menu = find(tile, '.kn-menu')
  const choice = linkedRow(pick)
  menu.append(
    ...KONNEKT_COMMANDS.map(([name, command]) => commandRow(name, command)),
    ...linked.map(linkedRow),
    choice,
  )
  await x.to(field)
  await x.click()
  menu.classList.add('on')
  await x.wait(panelMs())
  await x.to(choice)
  await x.click()
  menu.classList.remove('on')
  const chosen = find(field, 'span')
  chosen.textContent = SCENE_COMMANDS[pick].name
  chosen.classList.add('set')
  await x.wait(panelMs())

  const sw = find(tile, '.kn-switch')
  await x.to(find(sw, 'i'))
  await x.click()
  sw.classList.add('on')
  find(sw, 'span').textContent = 'On'
}

/** On the Commands tile: the new command is there, is run, and the console answers. */
async function run(x: Stage, pick: SceneCommandKey) {
  const row = linkedRow(pick)
  find(x.root, '.kn-cmds').append(row)
  find(x.root, '.kn-cmd .sc-meta').textContent = String(find(x.root, '.kn-cmds').children.length)
  if (!x.fast) fadeIn(row)
  await x.wait(1.5 * panelMs())
  await x.to(row)
  await x.click()
  const { command, response } = SCENE_COMMANDS[pick]
  const log = find(x.root, '.kn-console')
  log.append(consoleLine(['sent', `> ${command.slice(1)}`]))
  await x.wait(panelMs())
  log.append(consoleLine(['', response ?? '']))
}

export async function playKonnekt(x: Stage, variant: number) {
  const v = KONNEKT_VARIANTS[variant % KONNEKT_VARIANTS.length]
  // Kommands sits over Konnekt's Commands tile, on whichever side the layout puts it, and
  // Konnekt in front leaves a whole column of Kommands in view.
  const right = v.layout !== 'split'
  const kn = stageWindow(
    { left: right ? 0 : 178, top: 0, width: right ? 638 : 622, height: 450 },
    'back',
    konnektWindow(v.layout, v.server, v.linked),
  )
  const km = stageWindow(
    { left: right ? 290 : 0, top: 60, width: 510, height: 440 },
    'front opening',
    kommandsWindow({ saved: v.saved, linked: v.linked }),
  )
  x.mount(kn, km)
  await x.open(km)

  // Link it in Kommands: the tile takes the link mark, and joins Linked to Konnekt.
  const tile = find(km, `.sc-tile[data-key="${v.pick}"]`)
  await x.to(find(tile, '.sc-link'))
  await x.click()
  tile.classList.add('linked')
  const linked = find(km, '.sc-linked')
  const row = listRow(v.pick)
  x.slide([...linked.querySelectorAll<HTMLElement>('.sc-row')], () =>
    find(linked, '.sc-head').after(row),
  )
  if (!x.fast) fadeIn(row, 0.4 * panelMs())
  find(linked, '.sc-count').textContent = String(v.linked.length + 1)
  await x.wait(2 * panelMs())

  // Over to Konnekt, which comes forward with the command.
  await x.to(right ? [170, 250] : [640, 250])
  await x.click()
  await x.raise(kn, km)
  await x.wait(fastMs())
  await (v.layout === 'scheduler' ? schedule(x, v.pick, v.linked) : run(x, v.pick))
}
