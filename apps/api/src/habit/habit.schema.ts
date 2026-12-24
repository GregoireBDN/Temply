import { sql } from 'drizzle-orm'
import {
  check,
  date,
  foreignKey,
  pgTable,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { coreColumns } from '#/database/schema/core.schema'
import { ownerColumn, ownerPolicy } from '#/database/schema/owner'

export const HABIT_MAX_LENGTH = 60

export const habitsTable = pgTable(
  'habits',
  {
    ...coreColumns,
    userId: ownerColumn(),
    name: varchar('name', { length: HABIT_MAX_LENGTH }).notNull(),
  },
  (t) => [
    ownerPolicy('habits'),
    unique('habits_id_user_unique').on(t.id, t.userId),
    check('habits_name_not_empty', sql`${t.name} <> ''`),
  ],
)

/** One row for each day a habit was kept. */
export const habitDaysTable = pgTable(
  'habit_days',
  {
    ...coreColumns,
    userId: ownerColumn(),
    habitId: uuid('habit_id').notNull(),
    /** The day on the user's clock, whatever the hour. */
    day: date('day').notNull(),
  },
  (t) => [
    ownerPolicy('habit_days'),
    unique('habit_days_day_unique').on(t.userId, t.habitId, t.day),
    foreignKey({
      name: 'habit_days_habit_fk',
      columns: [t.habitId, t.userId],
      foreignColumns: [habitsTable.id, habitsTable.userId],
    }).onDelete('cascade'),
    // Tomorrow for the server is already today somewhere.
    check('habit_days_not_ahead', sql`${t.day} <= current_date + 1`),
  ],
)
