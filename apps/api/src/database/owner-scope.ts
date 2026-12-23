import { AsyncLocalStorage } from 'node:async_hooks'
import { sql } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import type * as schema from './schema'

export type Db = PostgresJsDatabase<typeof schema>
type Transaction = Parameters<Parameters<Db['transaction']>[0]>[0]

/** A user's transaction, or a savepoint inside it. */
interface Scope {
  tx: Transaction
  parent: Scope | null
  /** False once the transaction or the savepoint has ended. */
  open: boolean
  /** The savepoints of this scope run one after the other. */
  queue: Promise<unknown>
  /** `tx`, whose `transaction(...)` opens a scoped savepoint. */
  view: Db
}

const scopes = new AsyncLocalStorage<Scope>()

/** The innermost scope still open: one that has ended is never used. */
function currentScope(): Scope | undefined {
  let scope = scopes.getStore()
  while (scope && !scope.open) scope = scope.parent ?? undefined
  return scope
}

/** The open transaction of the request's user, if any. */
export const currentDb = (): Db | undefined => currentScope()?.view

function isWithin(scope: Scope, ancestor: Scope): boolean {
  for (let s: Scope | null = scope; s; s = s.parent)
    if (s === ancestor) return true
  return false
}

function openScope(tx: Transaction, parent: Scope | null): Scope {
  const view = Object.create(tx) as Db
  const scope: Scope = {
    tx,
    parent,
    open: true,
    queue: Promise.resolve(),
    view,
  }
  // From inside a savepoint, a call through an outer handle nests in it
  // instead of waiting for itself.
  view.transaction = ((fn: (tx: Transaction) => Promise<unknown>) => {
    const inner = currentScope()
    return savepoint(inner && isWithin(inner, scope) ? inner : scope, fn)
  }) as Db['transaction']
  return scope
}

async function runIn<T>(scope: Scope, fn: () => Promise<T>): Promise<T> {
  try {
    return await scopes.run(scope, fn)
  } finally {
    scope.open = false
  }
}

/**
 * Two savepoints opened side by side (a `Promise.all`) would mix on the one
 * connection and undo each other, so they wait in turn.
 */
function savepoint<T>(
  scope: Scope,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  const run = scope.queue.then(() =>
    scope.tx.transaction((tx) => {
      const inner = openScope(tx, scope)
      return runIn(inner, () => fn(inner.view as unknown as Transaction))
    }),
  )
  scope.queue = run.catch(() => undefined)
  return run
}

/** Runs `fn` in a new transaction of `pool` that belongs to `userId`. */
export function runAsOwner<T>(
  pool: Db,
  userId: string,
  fn: () => Promise<T>,
): Promise<T> {
  return pool.transaction(async (tx) => {
    // Local to the transaction: the connection goes back to the pool without it.
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`)
    const result = await runIn(openScope(tx, null), fn)
    // After a failed query whose error was caught, PostgreSQL answers COMMIT
    // with a silent rollback. This fails instead, so no write is lost quietly.
    await tx.execute(sql`select 1`)
    return result
  })
}
