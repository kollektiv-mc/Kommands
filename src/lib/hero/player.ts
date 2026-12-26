/**
 * The home page's hero, played into a host element.
 *
 * A command types itself, then each of its arguments moves into the editor tile it is
 * edited in; `//generate` goes on to drag a shape's gizmo, and `/execute` slots a step
 * in. docs/home-page.md is the design, and src/data/home/hero.ts the commands.
 *
 * Imperative DOM rather than React, deliberately. The move measures the typed line, puts
 * the tiles in place, measures again and animates between the two, all in one frame.
 * Routed through state the second half would land a commit later. The host is a `div`
 * React renders empty and never touches again.
 *
 * Every state is laid out at its real size before anything moves, and only transforms
 * and opacity animate. No box is ever smaller than what is in it, so nothing is cut off
 * on the way.
 *
 * Under reduced motion one command is laid out finished and held.
 */
import type { HeroArg, HeroCommand, HeroPart, HeroShape, HeroSlot, ShapeState } from './types'
import {
  ABORT,
  type Clock,
  EASE,
  OBJECT_ICONS,
  chevron,
  clock,
  cursorIcon,
  el,
  fadeIn,
  fastMs,
  find,
  findAll,
  flipMove,
  panelMs,
} from './dom'
import {
  buildShape,
  exprText,
  finishShape,
  palette,
  playShape,
  renderExpr,
  type Scene,
} from './shapeScene'

export { exprText } from './shapeScene'

/** Between one character and the next, and the longest any command takes to type. */
const TYPE_MS = 26
const TYPE_MAX_MS = 900

/** What only a tile shows: absent from the typed line, faded in once its tile arrives. */
const TILE_ONLY = '.hp-lab, .hp-hide, .hp-xtra'

function partNode(pt: HeroPart, swatch: string | undefined): HTMLElement {
  if (pt.kind === 'literal') return el('span', 'hp lit', el('span', 'hp-vt', pt.text))
  const ctl = el('span', 'hp-ctl')
  if (pt.stepper) ctl.append(el('span', 'hp-hide', '−'))
  if (swatch) {
    const sw = el('span', 'hp-sw')
    sw.style.backgroundColor = swatch
    ctl.append(el('span', 'hp-hide', sw))
  }
  const value = el('span', 'hv', el('span', 'hp-vt', pt.value))
  if (pt.raw !== undefined) value.append(el('span', 'hp-raw', pt.raw))
  ctl.append(value)
  if (pt.dropdown) ctl.append(el('span', 'hp-hide', chevron()))
  if (pt.stepper) ctl.append(el('span', 'hp-hide', '+'))

  const node = el('span', 'hp arg')
  if (pt.label) node.append(el('span', 'hp-lab', pt.label))
  if (pt.keyword) node.append(el('span', 'hp-kw', pt.keyword), ' ')
  // With no value of its own, the control held only text its chips now say.
  if (!pt.value) ctl.classList.add('empty')
  node.append(ctl)
  if (pt.chips || pt.add) {
    const chips = (pt.chips ?? []).map((chip) => {
      const c = el('span', 'hp-chip', `${chip.name} `, el('em', '', chip.value))
      if (chip.dropdown) c.append(chevron())
      return c
    })
    node.append(el('span', 'hp-xtra', ...chips))
    if (pt.add) find(node, '.hp-xtra').append(el('span', 'hp-chip hp-add', pt.add))
  }
  if (pt.late) node.classList.add('wait')
  return node
}

// ── Layout ──────────────────────────────────────────────────────────────────

/**
 * Where to cut tiles of these widths into rows: the fewest rows, but at least `min`,
 * that fit in `room`, and among those the cut whose widest row is narrowest, so no tile
 * is left alone on the last. Returns the index each row after the first starts at, or
 * null when some tile is wider than `room` on its own.
 */
export function cutRows(
  widths: readonly number[],
  gap: number,
  room: number,
  min: number,
): number[] | null {
  const n = widths.length
  const row = (a: number, b: number) =>
    widths.slice(a, b).reduce((t, w) => t + w, 0) + gap * (b - a - 1)
  const best = (a: number, k: number): { max: number; cuts: number[] } | null => {
    if (k === 1) return row(a, n) <= room ? { max: row(a, n), cuts: [] } : null
    let pick: { max: number; cuts: number[] } | null = null
    for (let c = a + 1; c <= n - k + 1; c++) {
      const rest = row(a, c) <= room ? best(c, k - 1) : null
      if (!rest) continue
      const max = Math.max(row(a, c), rest.max)
      if (!pick || max < pick.max) pick = { max, cuts: [c, ...rest.cuts] }
    }
    return pick
  }
  for (let k = Math.max(1, min); k <= n; k++) {
    const pick = best(0, k)
    if (pick) return pick.cuts
  }
  return null
}

/** Lay the tiles out once, unseen, and fix their rows. */
function fixRows(cmd: HTMLElement, nodes: HTMLElement[]) {
  cmd.classList.add('tiles', 'measure')
  const widths = nodes.map((e) => e.getBoundingClientRect().width)
  const gap = parseFloat(getComputedStyle(cmd).columnGap) || 0
  const cuts = cutRows(widths, gap, cmd.clientWidth, nodes.length > 3 ? 2 : 1)
  for (const at of cuts ?? []) nodes[at]?.before(el('span', 'hp-break'))
  cmd.classList.remove('tiles', 'measure')
}

/** Type as large as the page allows, or smaller where the command would run past three lines. */
function fitText(cmd: HTMLElement) {
  const css = getComputedStyle(cmd)
  const lines = 3 * (parseFloat(css.lineHeight) / parseFloat(css.fontSize))
  let size = parseFloat(css.fontSize)
  while (size > 16 && cmd.scrollHeight > lines * size + 1) {
    size *= 0.92
    cmd.style.setProperty('--fs', `${size.toFixed(1)}px`)
  }
}

// ── One command ─────────────────────────────────────────────────────────────

/** What one command plays on: its parts, its nodes, and the 3D view beside it. */
interface Stage {
  host: HTMLElement
  c: Clock
  h: HeroCommand
  parts: HeroPart[]
  cmd: HTMLElement
  nodes: HTMLElement[]
  shape: Scene | null
}

/** `//generate`'s 3D view: the structure, its tools when it takes an object, a cursor. */
function shapeView(host: HTMLElement, v: HeroShape, st: ShapeState, c: Clock): Scene {
  const cv = el('canvas')
  const cur = el('div', 'hero-cursor', cursorIcon())
  const viz = el('div', 'hero-viz', cv)
  if (v.object) {
    const add = el('span', 'on', 'Add')
    add.dataset.mode = 'add'
    const cut = el('span', '', 'Cut')
    cut.dataset.mode = 'cut'
    const obj = el('span', 'hero-obj', OBJECT_ICONS[v.object.name](), v.object.name)
    viz.append(el('div', 'hero-tools', obj, el('span', 'hero-mode', add, cut)))
  }
  viz.append(cur)
  host.append(viz)
  return { host, c, st, v, cv, cur, pal: palette(host) }
}

/** `//generate`'s two arguments, filled from the structure it builds this time. */
function partsFor(h: HeroCommand, v: HeroShape | null, st: ShapeState): HeroPart[] {
  return h.parts.map((pt) => {
    if (pt.kind !== 'arg' || !v) return pt
    if (pt.swatch === 'block') return { ...pt, value: v.block, swatch: v.colour }
    return pt.label === 'Expression' ? { ...pt, value: exprText(v, st) } : pt
  })
}

function stage(host: HTMLElement, h: HeroCommand, v: HeroShape | null, c: Clock): Stage {
  host.removeAttribute('data-out')
  host.dataset.layout = h.layout
  const st: ShapeState = v ? { ...v.init } : {}
  const parts = partsFor(h, v, st)
  const nodes = parts.map((pt) => {
    const node = partNode(pt, pt.kind === 'arg' ? pt.swatch : undefined)
    if (pt.kind === 'arg' && pt.label === 'Expression') node.dataset.param = 'expr'
    return node
  })
  const cmd = el('div', 'hero-cmd', ...nodes.flatMap((node) => [node, ' ']))
  host.replaceChildren(cmd)
  const shape = v ? shapeView(host, v, st, c) : null
  fitText(cmd)
  if (h.layout !== 'steps') fixRows(cmd, nodes)
  return { host, c, h, parts, cmd, nodes, shape }
}

/** Reduced motion: the finished command, held. */
function settle(s: Stage) {
  s.cmd.classList.add('tiles')
  s.host.dataset.built = ''
  if (s.shape) finishShape(s.shape)
  s.parts.forEach((pt, i) => {
    const node = s.nodes[i]
    if (!node || pt.kind !== 'arg') return
    node.classList.remove('wait')
    if (pt.append) find(node, '.hp-vt').append(pt.append)
  })
}

/**
 * The command types itself. It is laid out whole and unseen first, so a character only
 * ever appears: nothing already typed moves.
 */
async function typeOut({ c, cmd }: Stage) {
  const runs = findAll(cmd, '.hp:not(.wait) :is(.hp-kw, .hp-vt, .hp-raw)')
  const texts = runs.map((e) => e.textContent ?? '')
  const total = texts.reduce((n, t) => n + t.length, 0)
  const caret = el('span', 'hero-caret')
  let shown = -1
  const show = (count: number) => {
    if (count === shown) return
    shown = count
    let left = count
    runs.forEach((e, i) => {
      const text = texts[i] ?? ''
      const n = Math.max(0, Math.min(text.length, left))
      const here = left > 0 && left <= text.length
      left -= text.length
      e.replaceChildren(text.slice(0, n), el('span', 'untyped', text.slice(n)))
      if (here) e.insertBefore(caret, e.lastChild)
    })
  }
  show(0)
  await c.tween(Math.min(TYPE_MAX_MS, total * TYPE_MS), (t) => show(Math.ceil(t * total)))
  runs.forEach((e, i) => e.replaceChildren(texts[i] ?? ''))
  // Long enough to have read the end of it.
  await c.wait(panelMs())
}

/** Where a piece of typed text starts, its type size, and how strong it is. */
function typedAt(e: HTMLElement) {
  const r = e.getClientRects()[0] ?? e.getBoundingClientRect()
  return {
    x: r.left,
    y: r.top,
    w: r.width,
    h: r.height,
    fs: parseFloat(getComputedStyle(e).fontSize),
    opacity: getComputedStyle(e).opacity,
  }
}

/**
 * Each argument moves into its tile. The tiles are put in place whole; then every tile's
 * ground grows out of the text it stands for, the text slides to its place in it, and
 * what only the tile shows fades in.
 */
async function toTiles({ c, host, cmd, nodes }: Stage) {
  const shown = nodes.filter((e) => !e.classList.contains('wait'))
  // Text broken over two lines is on one in its tile, so it cannot slide there whole.
  const broken = findAll(cmd, ':is(.hp-kw, .hp-vt)').filter((e) => e.getClientRects().length > 1)
  for (const e of broken) e.classList.add('broken')
  const from = shown.map((node) => ({
    node,
    ground: typedAt(find(node, ':is(.hp-vt, .hp-raw):not(:empty)')),
    texts: findAll(node, ':is(.hp-kw, .hp-vt):not(:empty)').map((e) => ({ e, at: typedAt(e) })),
  }))
  // That, and typed text the tile shows as chips instead, fades where it was typed.
  if (cmd.querySelector('.hp-raw, .broken')) {
    const ghost = cmd.cloneNode(true) as HTMLElement
    ghost.classList.add('ghost')
    ghost.style.top = `${cmd.offsetTop}px`
    ghost.style.left = `${cmd.offsetLeft}px`
    ghost.style.width = `${cmd.offsetWidth}px`
    host.append(ghost)
    ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fastMs(), fill: 'forwards' })
  }
  cmd.classList.add('tiles')
  const to = from.map(({ node, ground, texts }) => ({
    node,
    ground,
    box: node.getBoundingClientRect(),
    texts: texts.map(({ e, at }) => ({ e, at, end: typedAt(e) })),
  }))
  // All at once: one setting off after another crosses the ones ahead of it.
  const timing = { duration: 1.25 * panelMs(), easing: EASE } as const
  const arrived = 0.6 * panelMs()
  for (const { node, ground, box, texts } of to) {
    const x = ground.x - box.left
    const y = ground.y - box.top
    const small = `translate(${x}px, ${y}px) scale(${ground.w / box.width}, ${ground.h / box.height})`
    node.animate(
      [
        { transform: small, opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: 'none', opacity: 1 },
      ],
      { ...timing, pseudoElement: '::before' },
    )
    for (const { e, at, end } of texts) {
      if (broken.includes(e)) {
        fadeIn(e, arrived)
        continue
      }
      const typed = `translate(${at.x - end.x}px, ${at.y - end.y}px) scale(${at.fs / end.fs})`
      const { opacity } = end
      e.animate(
        [
          { transform: typed, opacity: at.opacity },
          { transform: 'none', opacity },
        ],
        timing,
      )
    }
    for (const e of findAll(node, TILE_ONLY)) fadeIn(e, arrived)
    for (const e of findAll(node, '.hp-ctl')) fadeIn(e, arrived, '::before')
  }
  await c.wait(timing.duration)
  host.querySelector('.ghost')?.remove()
}

/** `/execute`: a step slots in above `run`, then the first step is edited. */
async function playSteps({ c, parts, nodes }: Stage) {
  await c.wait(1.5 * panelMs())
  const step = (is: (pt: HeroArg) => unknown) => {
    const i = parts.findIndex((pt) => pt.kind === 'arg' && is(pt))
    const pt = parts[i]
    const node = nodes[i]
    return pt?.kind === 'arg' && node ? { pt, node } : null
  }
  const late = step((pt) => pt.late)
  if (late) {
    const { node } = late
    flipMove(
      nodes.filter((e) => e !== node),
      () => node.classList.remove('wait'),
      c.fast,
    )
    fadeIn(node, 0.4 * panelMs())
    await c.wait(2.5 * panelMs())
  }
  const edited = step((pt) => pt.append)
  if (!edited) return
  const text = edited.pt.append ?? ''
  const value = find(edited.node, '.hp-vt')
  const caret = el('span', 'hero-caret')
  await c.tween(text.length * 1.5 * TYPE_MS, (t) =>
    value.replaceChildren(edited.pt.value + text.slice(0, Math.ceil(t * text.length)), caret),
  )
  await c.wait(panelMs())
  caret.remove()
}

async function playCommand(host: HTMLElement, h: HeroCommand, v: HeroShape | null, c: Clock) {
  const s = stage(host, h, v, c)
  if (c.fast) return settle(s)
  await typeOut(s)
  if (s.shape) {
    host.dataset.built = ''
    renderExpr(find(host, '.hp[data-param="expr"] .hp-vt'), s.shape.v, s.shape.st, '')
    await Promise.all([toTiles(s), buildShape(s.shape)])
    await playShape(s.shape)
  } else {
    await toTiles(s)
  }
  if (h.layout === 'steps') await playSteps(s)
  // The more there is to look at, the longer it stays.
  await c.wait(1400 + 200 * s.parts.length)
  host.setAttribute('data-out', '')
  await c.wait(fastMs())
  delete host.dataset.built
}

/** One play of the loop: a variation, and the shape it builds when it is `//generate`. */
export interface HeroPlay {
  slot: HeroSlot
  h: HeroCommand
  v: HeroShape | null
}

/** Every variation once, and `//generate` once per shape. */
export function heroPlays(slots: readonly HeroSlot[], shapes: readonly HeroShape[]): HeroPlay[] {
  return slots.flatMap((slot) =>
    slot.flatMap((h): HeroPlay[] =>
      h.layout === 'shape' ? shapes.map((v) => ({ slot, h, v })) : [{ slot, h, v: null }],
    ),
  )
}

/**
 * One round of the loop in a fresh random order: every play once, and never one command
 * twice in a row, across the wrap from the `after` slot too.
 */
export function shuffleRound(plays: readonly HeroPlay[], after?: HeroSlot): HeroPlay[] {
  const round = [...plays]
  // About one shuffle in forty qualifies; the cap only ends a set where none can.
  for (let tries = 0; tries < 1000; tries++) {
    for (let i = round.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const a = round[i]
      const b = round[j]
      if (a && b) [round[i], round[j]] = [b, a]
    }
    if (round.every((p, i) => p.slot !== (i ? round[i - 1]?.slot : after))) break
  }
  return round
}

/** Play the loop into `host` until the returned function is called. */
export function startHero(
  host: HTMLElement,
  slots: readonly HeroSlot[],
  shapes: readonly HeroShape[],
  reduced: boolean,
): () => void {
  const c = clock(reduced)
  const plays = heroPlays(slots, shapes)
  const run = async () => {
    if (!plays.length) return
    try {
      // The rows are measured in the web fonts, so the first command waits for them.
      if ('fonts' in document) await document.fonts.ready
      for (let last: HeroSlot | undefined; ;) {
        for (const p of shuffleRound(plays, last)) {
          await playCommand(host, p.h, p.v, c)
          if (c.fast) return
          last = p.slot
        }
      }
    } catch (e) {
      if (e !== ABORT) throw e
    }
  }
  void run()
  return () => {
    c.aborted = true
  }
}
