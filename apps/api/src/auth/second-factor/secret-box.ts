import * as crypto from 'node:crypto'
import { env } from '#/config/env'

const ALGORITHM = 'aes-256-gcm'
const KEY_BYTES = 32
const IV_BYTES = 12
/** The full tag, and nothing shorter: a cut one is easier to forge. */
const TAG_BYTES = 16

const key = Buffer.from(
  crypto.hkdfSync('sha256', env.JWT_SECRET, '', 'totp-secret', KEY_BYTES),
)

/**
 * The secret of an authenticator app has to be read back to check a code, so it
 * cannot be hashed: it is encrypted, for a copy of the database to be useless.
 * The key comes from `JWT_SECRET`: changing it leaves the recovery codes only.
 */
export function seal(text: string): string {
  const iv = crypto.randomBytes(IV_BYTES)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: TAG_BYTES,
  })
  const sealed = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), sealed]
    .map((part) => part.toString('base64url'))
    .join('.')
}

/** The text back, or nothing when it was sealed with another key. */
export function unseal(box: string): string | undefined {
  const [iv, tag, sealed] = box
    .split('.')
    .map((part) => Buffer.from(part, 'base64url'))
  try {
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: TAG_BYTES,
    })
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(sealed), decipher.final()]).toString()
  } catch {
    return undefined
  }
}
