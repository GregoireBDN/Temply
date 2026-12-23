/**
 * The PostgreSQL role every query of the API runs as, created by the migration
 * `0008`. It reads and writes rows, owns no table and has no `BYPASSRLS`, so
 * the owner policies apply to it. Migrations keep the account of `DATABASE_URL`.
 */
export const APP_ROLE = 'temply_app'
