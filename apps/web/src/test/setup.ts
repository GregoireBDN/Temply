import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has no layout; the code input asks what is under its last box.
if (typeof document !== 'undefined') document.elementFromPoint = () => null

// Unmount any rendered tree between tests so the jsdom DOM stays isolated.
afterEach(() => {
  cleanup()
})
