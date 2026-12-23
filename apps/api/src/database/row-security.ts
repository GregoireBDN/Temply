import { sql } from 'drizzle-orm'
import type { Db } from './owner-scope'

type Executor = Pick<Db, 'execute'>

/**
 * What would let a user read the rows of another: the API's role escapes the
 * policies, or a table with an owner has lost its own. Names roles and tables,
 * never rows. Empty when the protection holds.
 */
export async function rowSecurityProblems(db: Executor): Promise<string[]> {
  const roles = await db.execute<{ problem: string }>(sql`
    select 'role ' || rolname || ' bypasses row-level security' as problem
      from pg_roles
     where rolname = current_user and (rolsuper or rolbypassrls)
    union all
    select 'role ' || current_user || ' owns the table ' || tablename
      from pg_tables
     where schemaname = 'public' and tableowner = current_user
    order by 1`)
  const tables = await db.execute<{ problem: string }>(sql`
    select c.relname || case
        when not c.relrowsecurity then ': row-level security is off'
        else ': its only policy must be ' || c.relname || '_owner'
      end as problem
      from pg_class c
      join pg_attribute a on a.attrelid = c.oid and a.attname = 'user_id'
      join pg_attrdef d on d.adrelid = c.oid and d.adnum = a.attnum
     where c.relnamespace = 'public'::regnamespace
       and c.relkind in ('r', 'p')
       and pg_get_expr(d.adbin, d.adrelid) like '%app_user_id()%'
       and not (
         c.relrowsecurity
         and (
           select count(*) = 1 and bool_and(
                    p.polname = c.relname || '_owner'
                    and p.polcmd = '*'
                    and pg_get_expr(p.polqual, p.polrelid) = ${OWNER_ONLY}
                    and pg_get_expr(p.polwithcheck, p.polrelid) = ${OWNER_ONLY}
                  )
             from pg_policy p
            where p.polrelid = c.oid
         )
       )
     order by 1`)
  return [...roles, ...tables].map(({ problem }) => problem)
}

/** `ownerPolicy` as PostgreSQL prints it back. */
const OWNER_ONLY = '(user_id = ( SELECT app_user_id() AS app_user_id))'

/** Stops the API rather than serve rows without their protection. */
export async function assertRowSecurity(db: Executor): Promise<void> {
  const problems = await rowSecurityProblems(db)
  if (problems.length > 0)
    throw new Error(
      `Private rows are not protected:\n- ${problems.join('\n- ')}`,
    )
}
