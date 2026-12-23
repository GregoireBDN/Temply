import { Injectable } from '@nestjs/common'
import { and, eq, sql } from 'drizzle-orm'
import { AnalyticsService } from '#/analytics'
import { SessionsService } from '#/auth/sessions.service'
import type { SessionTokens } from '#/auth/sessions.service'
import { DatabaseService } from '#/database/database.service'
import {
  oauthAccountsTable,
  passkeysTable,
  usersTable,
} from '#/database/schema'
import type { Identity } from './id-token'
import { OAuthError } from './oauth.service'

const NAME_MAX = 255

/** Finds or creates the account behind a Google or Apple identity. */
@Injectable()
export class IdentitiesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly sessions: SessionsService,
    private readonly analytics: AnalyticsService,
  ) {}

  /** `givenName`: Apple gives the name beside the token, on the first sign-in only. */
  async signIn(
    identity: Identity,
    device: string | null,
    givenName?: string,
  ): Promise<SessionTokens> {
    const { userId, event } = await this.accountOf(identity, givenName)
    this.analytics.capture(userId, event, { method: identity.provider })
    return this.sessions.start(userId, device)
  }

  private async accountOf(identity: Identity, givenName?: string) {
    const [linked] = await this.db.db
      .select({ userId: oauthAccountsTable.userId })
      .from(oauthAccountsTable)
      .where(
        and(
          eq(oauthAccountsTable.provider, identity.provider),
          eq(oauthAccountsTable.providerId, identity.subject),
        ),
      )
    if (linked) return { userId: linked.userId, event: 'user_logged_in' }

    // Without a proof of the email, anyone could take someone else's address.
    const { email, emailVerified } = identity
    if (!email || !emailVerified) throw new OAuthError('email_unverified')

    const [existing] = await this.db.db
      .select({ id: usersTable.id, verifiedAt: usersTable.emailVerifiedAt })
      .from(usersTable)
      .where(sql`lower(${usersTable.email}) = ${email.toLowerCase()}`)
      .orderBy(sql`${usersTable.emailVerifiedAt} nulls last`)
      .limit(1)
    if (existing) {
      if (!identity.ownsMailbox) throw new OAuthError('email_taken')
      await this.link(existing.id, identity, existing.verifiedAt !== null)
      return { userId: existing.id, event: 'user_logged_in' }
    }

    const name = givenName ?? identity.name ?? email.split('@')[0]
    const userId = await this.create(identity, email, name)
    return { userId, event: 'user_signed_up' }
  }

  /**
   * Same mailbox, same person. But an account never verified may have been
   * opened by someone else on this address: its password, its passkeys and its
   * sessions go.
   */
  private async link(userId: string, identity: Identity, verified: boolean) {
    await this.db.db.transaction(async (tx) => {
      await tx.insert(oauthAccountsTable).values({
        userId,
        provider: identity.provider,
        providerId: identity.subject,
      })
      if (verified) return
      await tx.delete(passkeysTable).where(eq(passkeysTable.userId, userId))
      await this.sessions.endAll(userId, tx)
      await tx
        .update(usersTable)
        .set({ passwordHash: null, emailVerifiedAt: new Date() })
        .where(eq(usersTable.id, userId))
    })
  }

  private create(identity: Identity, email: string, name: string) {
    return this.db.db.transaction(async (tx) => {
      const [user] = await tx
        .insert(usersTable)
        .values({
          email,
          name: name.slice(0, NAME_MAX),
          emailVerifiedAt: new Date(),
        })
        .returning({ id: usersTable.id })
      await tx.insert(oauthAccountsTable).values({
        userId: user.id,
        provider: identity.provider,
        providerId: identity.subject,
      })
      return user.id
    })
  }
}
