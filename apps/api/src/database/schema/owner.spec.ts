import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { afterAll, describe, expect, it } from 'vitest'
import { env } from '#/config/env'
import { APP_ROLE } from '../app-role'
import { DatabaseService } from '../database.service'
import type { Db } from '../owner-scope'
import { assertRowSecurity, rowSecurityProblems } from '../row-security'

/**
 * Every table says whose rows it holds, read from the database itself: a new
 * table is checked without touching this file.
 */

/**
 * The tables without an owner, on purpose. A new table goes here only if it
 * belongs to nobody, or is read before the user is known (sign-in); its
 * queries then have to check the user themselves.
 */
const WITHOUT_OWNER = [
  'users',
  'oauth_accounts',
  'refresh_tokens',
  'password_reset_tokens',
  'email_verification_tokens',
  'passkeys',
  'passkey_challenges',
  'confirmation_tokens',
  'attempts',
  'totp_factors',
  'recovery_codes',
  'handoffs',
]

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]

/** Tables whose rows would have no owner, or would outlive them. */
async function tablesWithoutOwner(db: Pick<Db, 'execute'>): Promise<string[]> {
  const rows = await db.execute<{ name: string }>(sql`
    select c.relname as name
      from pg_class c
     where c.relnamespace = 'public'::regnamespace
       and c.relkind in ('r', 'p')
       and not exists (
         select 1
           from pg_attribute a
           join pg_attrdef d on d.adrelid = c.oid and d.adnum = a.attnum
           join pg_constraint k on k.conrelid = c.oid and k.conkey = array[a.attnum]
          where a.attrelid = c.oid
            and a.attname = 'user_id'
            and a.attnotnull
            and pg_get_expr(d.adbin, d.adrelid) = 'app_user_id()'
            and k.contype = 'f'
            and k.confrelid = 'public.users'::regclass
            and k.confdeltype = 'c'
       )
     order by 1`)
  return rows.map(({ name }) => name)
}

/** Links between two private tables that could reach the row of someone else. */
async function linksWithoutOwner(db: Pick<Db, 'execute'>): Promise<string[]> {
  const rows = await db.execute<{ link: string }>(sql`
    with private as (
      select a.attrelid as id, a.attnum as owner
        from pg_attribute a
        join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
       where a.attname = 'user_id'
         and pg_get_expr(d.adbin, d.adrelid) = 'app_user_id()'
    )
    select k.conrelid::regclass || ' → ' || k.confrelid::regclass as link
      from pg_constraint k
      join private child on child.id = k.conrelid
      join private parent on parent.id = k.confrelid
     where k.contype = 'f'
       and not (child.owner = any (k.conkey) and parent.owner = any (k.confkey))
     order by 1`)
  return rows.map(({ link }) => link)
}

describe('Row owners', () => {
  const database = new DatabaseService()
  // The account of the migrations, to break the rules in a transaction.
  const client = postgres(env.DATABASE_URL, { max: 1, onnotice: () => {} })
  const admin = drizzle(client) as unknown as Db

  afterAll(async () => {
    await database.onModuleDestroy()
    await client.end()
  })

  const ROLLBACK = new Error('rollback')
  const undone = (fn: (tx: Tx) => Promise<void>) =>
    admin
      .transaction(async (tx) => {
        await fn(tx)
        throw ROLLBACK
      })
      .catch((error: unknown) => {
        if (error !== ROLLBACK) throw error
      })

  it('gives every table an owner, except the listed ones', async () => {
    expect(await tablesWithoutOwner(database.db)).toEqual(
      [...WITHOUT_OWNER].sort(),
    )
  })

  it('links private rows of the same owner only', async () => {
    expect(await linksWithoutOwner(database.db)).toEqual([])
  })

  it('protects every private table, as the role of the API', async () => {
    const [{ role }] = await database.db.execute<{ role: string }>(
      sql`select current_user as role`,
    )
    expect(role).toBe(APP_ROLE)
    expect(await rowSecurityProblems(database.db)).toEqual([])
    await expect(assertRowSecurity(database.db)).resolves.toBeUndefined()
  })

  it('notices a table whose owner was forgotten', async () => {
    await undone(async (tx) => {
      await tx.execute(sql`create table spec_forgotten (id uuid)`)
      expect(await tablesWithoutOwner(tx)).toContain('spec_forgotten')
    })
  })

  it('notices a table with an owner but without its policy', async () => {
    await undone(async (tx) => {
      await tx.execute(sql`
        create table spec_open (user_id uuid not null default app_user_id())`)
      await tx.execute(sql`
        create table spec_wide (user_id uuid not null default app_user_id())`)
      await tx.execute(sql`alter table spec_wide enable row level security`)
      await tx.execute(
        sql`create policy spec_wide_owner on spec_wide using (true)`,
      )
      await tx.execute(sql.raw(`set local role ${APP_ROLE}`))
      expect(await rowSecurityProblems(tx)).toEqual([
        'spec_open: row-level security is off',
        'spec_wide: its only policy must be spec_wide_owner',
      ])
    })
  })

  it('notices a link that forgets the owner', async () => {
    await undone(async (tx) => {
      await tx.execute(sql`
        create table spec_parent (
          id uuid primary key,
          user_id uuid not null default app_user_id(),
          unique (id, user_id)
        )`)
      await tx.execute(sql`
        create table spec_child (
          user_id uuid not null default app_user_id(),
          good uuid,
          bad uuid references spec_parent (id),
          foreign key (good, user_id) references spec_parent (id, user_id)
        )`)
      expect(await linksWithoutOwner(tx)).toEqual(['spec_child → spec_parent'])
    })
  })

  it('refuses to start under a role that escapes the policies', async () => {
    await expect(assertRowSecurity(admin)).rejects.toThrow(
      /not protected:\n- role/,
    )
  })
})
