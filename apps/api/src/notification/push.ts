/** `gone`: this device will never answer again, forget it. */
export type PushOutcome = 'sent' | 'gone' | 'failed'

/** A push not delivered within a day is dropped. */
export const PUSH_TTL_SECONDS = 24 * 60 * 60
export const PUSH_TIMEOUT_MS = 10_000
