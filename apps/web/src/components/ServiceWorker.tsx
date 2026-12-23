import { useEffect } from 'react'

/** Registers `/sw.js`, in production only: it would get in the way of `dev`. */
export function ServiceWorker() {
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.warn('Service worker not registered', error)
    })
  }, [])
  return null
}
