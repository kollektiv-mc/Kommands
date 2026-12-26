/**
 * The DOM and motion primitives of the hero and the download page's scenes: an
 * abortable clock, element builders, icons, and the moves both use.
 */
import type { HeroShape } from './types'
import { durationMs } from '../motion'

export const ABORT = Symbol('abort')

/** Leaves at once and settles late, so a move is read as done well before it ends. */
export const EASE = 'cubic-bezier(.2,.9,.25,1)'
/** The app's own two durations, from the token layer: a small change, and a move. */
export const fastMs = () => durationMs('--duration-fast', 150)
export const panelMs = () => durationMs('--duration-panel', 280)

export interface Clock {
  aborted: boolean
  fast: boolean
  /** While set, waits stop counting: a scene scrolled out of view holds where it is. */
  paused: boolean
  wait: (ms: number) => Promise<void>
  /** Call `draw` every frame with how far through `ms` it is, ending on exactly 1. */
  tween: (ms: number, draw: (t: number) => void) => Promise<void>
}

export function clock(fast: boolean): Clock {
  const tween: Clock['tween'] = (ms, draw) =>
    new Promise((resolve, reject) => {
      if (c.aborted) return reject(ABORT)
      if (c.fast) {
        draw(1)
        void Promise.resolve().then(() => (c.aborted ? reject(ABORT) : resolve()))
        return
      }
      let left = ms
      let last = performance.now()
      const tick = (now: number) => {
        if (c.aborted) return reject(ABORT)
        // A frame can be stamped before the call that asked for it.
        if (!c.paused) left -= Math.max(0, now - last)
        last = now
        draw(left <= 0 ? 1 : 1 - left / ms)
        if (left <= 0) resolve()
        else requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
  const c: Clock = {
    aborted: false,
    fast,
    paused: false,
    tween,
    wait: (ms) => tween(ms, () => {}),
  }
  return c
}

// ── DOM ─────────────────────────────────────────────────────────────────────

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  node.append(...children)
  return node
}

export function find(root: ParentNode, selector: string): HTMLElement {
  const node = root.querySelector<HTMLElement>(selector)
  if (!node) throw new Error(`hero: no ${selector}`)
  return node
}

export function findAll(root: ParentNode, selector: string): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(selector)]
}

const SVG_NS = 'http://www.w3.org/2000/svg'

/** A small line icon, drawn in currentColor. */
export function icon(
  size: number,
  view: string,
  draw: (svg: SVGSVGElement) => void,
): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('viewBox', view)
  svg.setAttribute('aria-hidden', 'true')
  draw(svg)
  return svg
}

export function shape(svg: SVGSVGElement, tag: string, attrs: Record<string, string>) {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  svg.append(node)
}

export const stroke = (width: string) => ({
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': width,
})

export const chevron = () =>
  icon(9, '0 0 10 10', (s) => shape(s, 'path', { d: 'M2 3.5 5 6.5 8 3.5', ...stroke('1.4') }))
export const cursorIcon = () =>
  icon(20, '0 0 20 24', (s) => {
    s.setAttribute('height', '24')
    shape(s, 'path', {
      d: 'M3 2v17l4.4-4.1 3 6.6 3-1.4-3-6.4h6z',
      fill: 'currentColor',
      stroke: 'var(--bg-base)',
      'stroke-width': '1.3',
      'stroke-linejoin': 'round',
    })
  })

export const OBJECT_ICONS: Record<NonNullable<HeroShape['object']>['name'], () => SVGSVGElement> = {
  Sphere: () =>
    icon(13, '0 0 14 14', (s) => {
      shape(s, 'circle', { cx: '7', cy: '7', r: '5.5', ...stroke('1.4') })
      shape(s, 'ellipse', { cx: '7', cy: '7', rx: '5.5', ry: '2', ...stroke('1') })
    }),
  Cylinder: () =>
    icon(13, '0 0 14 14', (s) => {
      shape(s, 'ellipse', { cx: '7', cy: '3.5', rx: '5', ry: '2', ...stroke('1.3') })
      shape(s, 'path', { d: 'M2 3.5v7c0 1.1 2.2 2 5 2s5-.9 5-2v-7', ...stroke('1.3') })
    }),
  Box: () =>
    icon(13, '0 0 14 14', (s) =>
      shape(s, 'path', {
        d: 'M7 1.5l5 2.5v6L7 12.5 2 10V4z M2 4l5 2.5L12 4 M7 6.5v6',
        ...stroke('1.2'),
        'stroke-linejoin': 'round',
      }),
    ),
}

// ── Motion helpers ──────────────────────────────────────────────────────────

/** Slide elements from where they were to where `mutate` leaves them. */
export function flipMove(els: HTMLElement[], mutate: () => void, fast: boolean, scale = 1) {
  const before = new Map(els.map((e) => [e, e.getBoundingClientRect()]))
  mutate()
  if (fast) return
  const after = els.map((e) => [e, e.getBoundingClientRect()] as const)
  for (const [e, n] of after) {
    const b = before.get(e)
    if (!b || !e.isConnected) continue
    const dx = (b.left - n.left) / scale
    const dy = (b.top - n.top) / scale
    if (Math.abs(dx) + Math.abs(dy) < 0.5) continue
    e.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
      duration: panelMs(),
      easing: EASE,
    })
  }
}

/** Fade an element in, held invisible until its delay is over. */
export function fadeIn(e: HTMLElement, delay = 0, pseudoElement?: string) {
  e.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: fastMs(),
    delay,
    fill: 'backwards',
    pseudoElement,
  })
}
