import { Injectable, UnauthorizedException } from '@nestjs/common'
import { createHash, randomBytes } from 'node:crypto'
import { eq, lt } from 'drizzle-orm'
import { env } from '#/config/env'
import { DatabaseService } from '#/database/database.service'
import { handoffsTable as handoffs } from './handoffs.schema'

const TTL_MS = 60 * 1000

/** Opens the mobile app (`scheme` in `apps/mobile/app.json`). */
export const APP_LINK = `${env.APP_SCHEME}://signed-in`

const sha256 = (value: string) => createHash('sha256').update(value)

/**
 * The mobile app opens the phone's browser for what only a web page can do:
 * Google, and the passkeys of this site. The browser gives back a link with a
 * code, never a session: a link can be read by another app. The code is worth
 * nothing without the secret kept by the app that started (PKCE, RFC 7636).
 */
@Injectable()
export class HandoffsService {
  constructor(private readonly db: DatabaseService) {}

  /** The link back to the app, good once, for a minute. */
  async toApp(userId: string, challenge: string): Promise<string> {
    const code = randomBytes(32).toString('base64url')
    await this.db.db.delete(handoffs).where(lt(handoffs.expiresAt, new Date()))
    await this.db.db.insert(handoffs).values({
      userId,
      challenge,
      codeHash: sha256(code).digest('hex'),
      expiresAt: new Date(Date.now() + TTL_MS),
    })
    return `${APP_LINK}?code=${code}`
  }

  /** The account to open; the code is used up, even with a wrong secret. */
  async redeem(code: string, verifier: string): Promise<string> {
    const [handoff] = await this.db.db
      .delete(handoffs)
      .where(eq(handoffs.codeHash, sha256(code).digest('hex')))
      .returning()
    const challenge = sha256(verifier).digest('base64url')
    if (
      !handoff ||
      handoff.expiresAt < new Date() ||
      handoff.challenge !== challenge
    )
      throw new UnauthorizedException()
    return handoff.userId
  }
}
