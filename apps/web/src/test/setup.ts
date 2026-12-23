import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no layout; the code input asks what is under its last box.
// Nor a screen size: every component is on a computer.
if (typeof document !== 'undefined') {
  document.elementFromPoint = () => null
  window.matchMedia = (media) =>
    Object.assign(new EventTarget(), {
      media,
      matches: false,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
    })
}

// Unmount any rendered tree between tests so the jsdom DOM stays isolated.
afterEach(() => {
  cleanup()
})
