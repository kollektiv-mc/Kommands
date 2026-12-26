/**
 * A scene's stage: a fixed 800 × 500 desktop, scaled to its box, where app windows
 * open and close and a cursor moves between them.
 *
 * Every position here is in that logical space, so a scene is written once and plays the
 * same at any width. A scene drives it through `Stage`: move the cursor to an element or
 * a point, click, type into an element, open a window, bring one forward.
 */
import {
  EASE,
  cursorIcon,
  el,
  fadeIn,
  fastMs,
  findAll,
  flipMove,
  panelMs,
  type Clock,
} from '../hero/dom'

export const STAGE_W = 800

export type Point = [number, number]

/** A window's box on the stage. */
export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** The cursor starts, and returns at each scene, at the stage's lower right. */
const CURSOR_HOME: Point = [740, 460]
const TYPE_MS = 28

export interface Stage {
  root: HTMLElement
  fast: boolean
  wait: (ms: number) => Promise<void>
  /** An element's centre, in stage coordinates. */
  centre: (target: Element) => Point
  /** Replace the stage's windows; those not marked `opening` open at once. */
  mount: (...windows: HTMLElement[]) => void
  /** Move the cursor; what it lands on shows its hover state, as it would in the app. */
  to: (target: Element | Point) => Promise<void>
  click: () => Promise<void>
  type: (target: HTMLElement, text: string) => Promise<void>
  open: (win: HTMLElement) => Promise<void>
  raise: (front: HTMLElement, back: HTMLElement) => Promise<void>
  /** Change the page and slide `els` from where they were. */
  slide: (els: HTMLElement[], mutate: () => void) => void
}

/** A window on the stage, placed at `box`; `opening` holds it closed until `open`. */
export function stageWindow(box: Box, className: string, content: HTMLElement): HTMLElement {
  const win = el('div', `sc-win ${className}`, content)
  win.style.left = `${box.left}px`
  win.style.top = `${box.top}px`
  win.style.width = `${box.width}px`
  win.style.height = `${box.height}px`
  return win
}

export function stage(root: HTMLElement, c: Clock): Stage {
  const cursor = el('div', 'sc-cursor', cursorIcon())
  let under: Element | null = null
  const place = ([x, y]: Point, ms: number) => {
    cursor.style.transition = `transform ${c.fast ? 0 : ms}ms ${EASE}, opacity ${fastMs()}ms`
    cursor.style.transform = `translate(${x - 3}px, ${y - 2}px)`
  }
  const scale = () => root.getBoundingClientRect().width / STAGE_W || 1

  const centre = (target: Element): Point => {
    const r = target.getBoundingClientRect()
    const o = root.getBoundingClientRect()
    const k = scale()
    return [(r.left - o.left + r.width / 2) / k, (r.top - o.top + r.height / 2) / k]
  }

  return {
    root,
    fast: c.fast,
    wait: c.wait,
    centre,
    mount(...windows) {
      root.replaceChildren(...windows, cursor)
      place(CURSOR_HOME, 0)
      if (c.fast) {
        windows.forEach((w) => w.classList.remove('opening'))
        return
      }
      const open = windows.filter((w) => !w.classList.contains('opening'))
      open.forEach((w) => w.classList.add('opening'))
      void root.offsetWidth
      open.forEach((w) => w.classList.remove('opening'))
      fadeIn(cursor)
    },
    async to(target) {
      const ms = 1.4 * panelMs()
      place(Array.isArray(target) ? target : centre(target), ms)
      // The curve is most of the way there by now, so the pointer is over it.
      await c.wait(0.4 * ms)
      under?.classList.remove('hover')
      under = Array.isArray(target) ? null : target.closest('.sc-hot')
      under?.classList.add('hover')
      await c.wait(0.6 * ms)
    },
    async click() {
      const pressed = under
      cursor.classList.add('down')
      pressed?.classList.add('press')
      await c.wait(90)
      cursor.classList.remove('down')
      pressed?.classList.remove('press')
      await c.wait(60)
    },
    type: (target, text) =>
      c.tween(text.length * TYPE_MS, (t) => {
        target.textContent = text.slice(0, Math.ceil(t * text.length))
      }),
    async open(win) {
      if (!c.fast) await c.wait(0.5 * panelMs())
      win.classList.remove('opening')
      await c.wait(panelMs())
    },
    async raise(front, back) {
      // A picture of it fades in over the other window, and it changes places behind
      // that. The two would otherwise swap in one frame where they overlap.
      const rising = front.cloneNode(true) as HTMLElement
      rising.classList.replace('back', 'rising')
      if (!c.fast) {
        cursor.before(rising)
        fadeIn(rising)
      }
      back.classList.replace('front', 'back')
      await c.wait(fastMs())
      front.style.transition = 'none'
      front.classList.replace('back', 'front')
      void front.offsetWidth
      front.style.transition = ''
      rising.remove()
    },
    slide: (els, mutate) => flipMove(els, mutate, c.fast, scale()),
  }
}

/** Every window leaves before the next scene's arrive. */
export async function closeAll(root: HTMLElement, c: Clock) {
  const windows = findAll(root, '.sc-win')
  if (c.fast || windows.length === 0) return
  windows.forEach((w) => w.classList.add('closing'))
  findAll(root, '.sc-cursor').forEach((k) => k.classList.add('gone'))
  await c.wait(fastMs())
}
