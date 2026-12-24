import { Injectable } from '@nestjs/common'
import { eq, gte, sql } from 'drizzle-orm'
import { AnalyticsService } from '#/analytics'
import { SessionsService } from '#/auth/sessions.service'
import type { SessionTokens } from '#/auth/sessions.service'
import { DatabaseService } from '#/database/database.service'
import { usersTable } from '#/database/schema'

/** `.test` receives no email, so nobody can take this account over by email. */
export const DEMO_USER = { email: 'demo@temply.test', name: 'Camille Démo' }

type Fill = () => Promise<void>

/** One account that every visitor shares. It has no password. */
@Injectable()
export class DemoService {
  private readonly fills: Fill[] = []

  constructor(
    private readonly database: DatabaseService,
    private readonly sessions: SessionsService,
    private readonly analytics: AnalyticsService,
  ) {}

  /**
   * Called when a module starts: what `fill` writes, as the demo user, is there
   * each time the account is new. Invented data only.
   */
  fillWith(fill: Fill): void {
    this.fills.push(fill)
  }

  async signIn(device: string | null): Promise<SessionTokens> {
    const id = await this.account()
    this.analytics.capture(id, 'user_logged_in', { method: 'demo' })
    return this.sessions.start(id, device)
  }

  /**
   * The first visitor of a day finds a new account: what the others did is
   * gone, their sessions included, and its dates are recent again.
   */
  private account(): Promise<string> {
    const id = crypto.randomUUID()
    return this.database.asOwner(id, async () => {
      const { db } = this.database
      // One visitor at a time, or two of them would create it together.
      await db.execute(sql`select pg_advisory_xact_lock(hashtext('demo'))`)
      const isDemo = eq(usersTable.email, DEMO_USER.email)
      const [today] = await db
        .update(usersTable)
        .set(DEMO_USER)
        .where(
          sql`${isDemo} and ${gte(usersTable.createdAt, sql`current_date`)}`,
        )
        .returning({ id: usersTable.id })
      if (today) return today.id
      await db.delete(usersTable).where(isDemo)
      await db
        .insert(usersTable)
        .values({ ...DEMO_USER, id, emailVerifiedAt: new Date() })
      for (const fill of this.fills) await fill()
      return id
    })
  }
}
