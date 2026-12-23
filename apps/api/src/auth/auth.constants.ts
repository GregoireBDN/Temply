export const BCRYPT_SALT_ROUNDS = 10
/** Short-lived access token (JWT) — 15 minutes. */
export const ACCESS_TOKEN_TTL_SECONDS = 60 * 15
/** Long-lived rotating refresh token — 30 days. */
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30
export const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TTL_SECONDS * 1000
/** How long a renewed token may be presented again, when the answer was lost. */
export const REFRESH_GRACE_MS = 60 * 1000
export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000
export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000

/** Code typed in the app instead of opening the email's link. */
export const CODE_LENGTH = 6
export const CODE_TTL_MS = 15 * 60 * 1000
/** Tries of one code. Also a database rule: changing it needs a migration. */
export const CODE_MAX_ATTEMPTS = 5
/** Tries over 24 hours, all codes of an account together: a new code is not a new chance. */
export const CODE_MAX_DAILY_ATTEMPTS = 20

export const AUTH_ERRORS = {
  EMAIL_IN_USE: 'Email already in use',
  INVALID_CREDENTIALS: 'Invalid credentials',
  INVALID_VERIFICATION_LINK: 'Invalid or expired link',
  USER_NOT_FOUND: 'User not found',
  EMAIL_ALREADY_VERIFIED: 'Email already verified',
  INVALID_RESET_TOKEN: 'Invalid or expired token',
  INVALID_CODE: 'Invalid or expired code',
  SESSION_NOT_FOUND: 'Session not found',
  INVALID_REFRESH_TOKEN: 'Invalid or expired session',
  INVALID_PASSKEY: 'Passkey refused',
  TOO_MANY_PASSKEYS: 'Too many passkeys',
  LAST_SIGN_IN_METHOD: 'This is the last way to sign in',
} as const
