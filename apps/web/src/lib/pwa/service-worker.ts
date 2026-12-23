import worker from './worker.js?raw'
import { offlinePage } from './offline-page'

/** The text of `/sw.js`: it changes with the offline page, so phones update. */
export const serviceWorker = `const OFFLINE_PAGE = ${JSON.stringify(offlinePage)}\n${worker}`
