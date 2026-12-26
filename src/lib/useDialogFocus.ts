import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

/**
 * Moves the keyboard into a dialog as it opens, and back to where it was as it closes.
 *
 * `target` is the element to focus: the dialog itself (with `tabIndex={-1}`), or the one
 * control in it that should answer Enter. Something inside that took the focus for
 * itself keeps it.
 */
export function useDialogFocus(target: RefObject<HTMLElement | null>) {
  const before = useRef<Element | null>(null)
  // Ahead of every effect inside the dialog, any of which may move the focus.
  useLayoutEffect(() => {
    before.current ??= document.activeElement
  }, [])
  useEffect(() => {
    const el = target.current
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true })
    return () => {
      const back = before.current
      // A frame later: what the dialog covered is `inert` until the commit after it goes.
      requestAnimationFrame(() => {
        const free = document.activeElement === document.body
        if (free && back instanceof HTMLElement) back.focus({ preventScroll: true })
      })
    }
  }, [target])
}
