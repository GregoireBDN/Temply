import type { ErrorKind } from '@temply/ui'

/** What browsers say when a request got no answer (Chrome, Safari, Firefox). */
const NO_ANSWER = /failed to fetch|load failed|networkerror/i

/** Which error screen a failed route gets. */
export function errorKindOf(error: unknown): ErrorKind {
  const noAnswer = error instanceof TypeError && NO_ANSWER.test(error.message)
  if (!noAnswer) return 'unexpected'
  return navigator.onLine ? 'server' : 'offline'
}
