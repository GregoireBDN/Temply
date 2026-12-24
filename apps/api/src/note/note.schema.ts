import { sql } from 'drizzle-orm'
import { check, index, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core'
import { coreColumns } from '#/database/schema/core.schema'
import { ownerColumn, ownerPolicy } from '#/database/schema/owner'

export const NOTE_MAX_LENGTH = 2000

/** The example of a private table: copy it, `ownerColumn` and `ownerPolicy` included. */
export const notesTable = pgTable(
  'notes',
  {
    ...coreColumns,
    userId: ownerColumn(),
    text: varchar('text', { length: NOTE_MAX_LENGTH }).notNull(),
    /** When it was ticked off; empty while it is still to do. */
    doneAt: timestamp('done_at'),
  },
  (t) => [
    ownerPolicy('notes'),
    index('notes_user_idx').on(t.userId, t.createdAt),
    check('notes_text_not_empty', sql`${t.text} <> ''`),
  ],
)

export type Note = typeof notesTable.$inferSelect
