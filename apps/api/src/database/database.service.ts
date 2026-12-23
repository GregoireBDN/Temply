import {
  Injectable,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { env } from '#/config/env'
import { APP_ROLE } from './app-role'
import { currentDb, type Db, runAsOwner } from './owner-scope'
import { assertRowSecurity } from './row-security'
import * as schema from './schema'

@Injectable()
export class DatabaseService implements OnApplicationBootstrap, OnModuleDestroy {
  private client: postgres.Sql | undefined
  private _pool: Db | undefined

  /**
   * The transaction of the signed-in user during their request, else the
   * connection pool, which sees no private row.
   */
  get db(): Db {
    return currentDb() ?? this.pool
  }

  private get pool(): Db {
    if (!this._pool) {
      this.client = postgres(env.DATABASE_URL, {
        // Every connection starts under the role the owner policies apply to.
        connection: { role: APP_ROLE },
      })
      this._pool = drizzle(this.client, { schema })
    }
    return this._pool
  }

  /** In production, no request is served without the owner policies. */
  async onApplicationBootstrap(): Promise<void> {
    if (env.isProduction) await assertRowSecurity(this.pool)
  }

  /**
   * Runs `fn` in one transaction that reads and writes as `userId`: `db` is
   * that transaction for everything `fn` awaits, and a failure undoes all of
   * it. `OwnerScopeInterceptor` does it for each request; a job calls it itself.
   */
  asOwner<T>(userId: string, fn: () => Promise<T>): Promise<T> {
    return runAsOwner(this.pool, userId, fn)
  }

  /** Lightweight round-trip used by the health check to confirm the DB answers. */
  async ping(): Promise<void> {
    await this.db.execute(sql`SELECT 1`)
  }

  /**
   * Drain the Postgres connection pool on shutdown. Wired up via
   * `app.enableShutdownHooks()` so SIGTERM/SIGINT close connections cleanly
   * instead of leaving them dangling.
   */
  async onModuleDestroy(): Promise<void> {
    await this.client?.end()
  }
}
