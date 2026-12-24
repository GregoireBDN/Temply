import { useSyncExternalStore } from 'react'

/** Less than this is a toolbar of the browser that moved, not a keyboard. */
const SMALLEST_PX = 40

function subscribe(onChange: () => void) {
  const view = window.visualViewport
  view?.addEventListener('resize', onChange)
  // iOS slides the page behind the keyboard, without resizing again.
  view?.addEventListener('scroll', onChange)
  return () => {
    view?.removeEventListener('resize', onChange)
    view?.removeEventListener('scroll', onChange)
  }
}

function measure(): number {
  const view = window.visualViewport
  // Zoomed in with two fingers, the visible part shrinks without a keyboard.
  if (!view || view.scale > 1.01) return 0
  const hidden = window.innerHeight - view.height - view.offsetTop
  return hidden < SMALLEST_PX ? 0 : Math.round(hidden)
}

/**
 * How much of the bottom of the page the phone's keyboard hides. Phones lay it
 * over the page: what is fixed at the bottom ends up under it.
 */
export function useKeyboardHeight(): number {
  return useSyncExternalStore(subscribe, measure, () => 0)
}
