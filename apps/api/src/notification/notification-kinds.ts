/**
 * Every kind of notification the app sends. To add one: a line here, then
 * `NotificationService.notify(...)` where it happens. No migration needed.
 */
interface KindDefinition {
  /** Its name in the settings. */
  label: string
  /** Until the user chooses: to their devices, by email. */
  push: boolean
  email: boolean
  /** The email always goes: the user could otherwise miss a stolen account. */
  emailLocked?: true
}

export const NOTIFICATION_KINDS = {
  new_sign_in: { label: 'Nouvelle connexion', push: true, email: true },
  account_security: {
    label: 'Sécurité du compte',
    push: true,
    email: true,
    emailLocked: true,
  },
} as const satisfies Record<string, KindDefinition>

export type NotificationKind = keyof typeof NOTIFICATION_KINDS

export const KIND_NAMES = Object.keys(NOTIFICATION_KINDS) as NotificationKind[]

export const isEmailLocked = (kind: NotificationKind): boolean =>
  'emailLocked' in NOTIFICATION_KINDS[kind]

/** Shown on a locked screen: never put anything private in it. */
export interface NotificationMessage {
  title: string
  body?: string
  /** The page it opens, a path of the app such as `/profile`. */
  url: string
}
