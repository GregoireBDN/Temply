import { Injectable } from '@nestjs/common'
import { AnalyticsService } from '#/analytics'
import { SessionsService } from '#/auth/sessions.service'
import type { SessionTokens } from '#/auth/sessions.service'
import { DatabaseService } from '#/database/database.service'
import { usersTable } from '#/database/schema'

/** `.test` receives no email, so nobody can take this account over by email. */
export const DEMO_USER = { email: 'demo@temply.test', name: 'Camille Démo' }

/** One account that every visitor shares. It has no password. */
@Injectable()
export class DemoService {
  constructor(
    private readonly db: DatabaseService,
    private readonly sessions: SessionsService,
    private readonly analytics: AnalyticsService,
  ) {}

  /** Creates the account when it is missing: first visit, or a visitor deleted it. */
  async signIn(device: string | null): Promise<SessionTokens> {
    const [user] = await this.db.db
      .insert(usersTable)
      .values({ ...DEMO_USER, emailVerifiedAt: new Date() })
      .onConflictDoUpdate({ target: usersTable.email, set: DEMO_USER })
      .returning({ id: usersTable.id })
    this.analytics.capture(user.id, 'user_logged_in', { method: 'demo' })
    return this.sessions.start(user.id, device)
  }
}
