import { useSyncExternalStore } from 'react'

const MOBILE = '(max-width: 767px)'

function subscribe(onChange: () => void) {
  const query = window.matchMedia(MOBILE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/**
 * Right from the first render in the browser: what opens on a phone never
 * starts as its desktop version, which would lose the focus and the keyboard.
 */
export function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MOBILE).matches,
    () => false,
  )
}
