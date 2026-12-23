import '#/load-env'
import { resolve } from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { env } from '#/config/env'

/**
 * Applies the pending migrations of `drizzle/`, in the production image:
 * `node dist/database/migrate.js`. `drizzle-kit` is a development tool, absent
 * there; both read the same journal, so either can follow the other.
 */
const MIGRATIONS_FOLDER = resolve(__dirname, '../../drizzle')

async function main() {
  const client = postgres(env.DATABASE_URL, {
    max: 1,
    // Postgres says « already exists, skipping » on every run.
    onnotice: () => undefined,
  })
  try {
    await migrate(drizzle(client), { migrationsFolder: MIGRATIONS_FOLDER })
    console.log('Migrations applied.')
  } finally {
    await client.end()
  }
}

main().catch((error: unknown) => {
  console.error('Migration failed:', error)
  process.exit(1)
})
