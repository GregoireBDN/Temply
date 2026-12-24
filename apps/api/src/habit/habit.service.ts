import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { and, asc, eq, sql } from 'drizzle-orm'
import { DatabaseService } from '#/database/database.service'
import type { HabitBoardDto, HabitDayDto, WriteHabitDto } from './habit.dto'
import { habitDaysTable, habitsTable } from './habit.schema'

const DAYS_OF_WEEK = 7
const DAY = 24 * 60 * 60 * 1000
/** How far ahead of UTC the first clocks of the world are. */
const EARLIEST_CLOCK = 14 * 60 * 60 * 1000

const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10)

type Figures = Record<'streak' | 'best', number> & {
  id: string
  week: string[] | null
}

/** Like the notes, no query names the user: PostgreSQL does. */
@Injectable()
export class HabitService {
  constructor(private readonly database: DatabaseService) {}

  /** The week and the streaks are those of the user's clock. */
  async board(timeZone: string): Promise<HabitBoardDto> {
    const { db } = this.database
    const [{ monday, today }] = await db.execute<{
      monday: string
      today: number
    }>(sql`
      select date_trunc('week', here)::date::text as monday,
             extract(isodow from here)::int - 1 as today
        from (select now() at time zone ${timeZone}::text as here) clock`)
    const days = Array.from({ length: DAYS_OF_WEEK }, (_, i) =>
      isoDay(Date.parse(monday) + i * DAY),
    )
    const habits = await db
      .select({ id: habitsTable.id, name: habitsTable.name })
      .from(habitsTable)
      .orderBy(asc(habitsTable.createdAt), asc(habitsTable.id))
    const figures = new Map(
      (await this.figures(days[today], monday)).map((row) => [row.id, row]),
    )
    return {
      days,
      today,
      month: await this.month(days[today]),
      habits: habits.map((habit) => {
        const kept = figures.get(habit.id)
        return {
          ...habit,
          week: days.map((day) => kept?.week?.includes(day) ?? false),
          streak: kept?.streak ?? 0,
          best: kept?.best ?? 0,
        }
      }),
    }
  }

  private async month(today: string): Promise<number[]> {
    const rows = await this.database.db.execute<{ kept: number }>(sql`
      select count(d.id)::int as kept
        from generate_series(
               date_trunc('month', ${today}::timestamp),
               date_trunc('month', ${today}::timestamp) + interval '1 month - 1 day',
               interval '1 day') as cell
        left join ${habitDaysTable} d on d.day = cell::date
       group by cell
       order by cell`)
    return rows.map(({ kept }) => kept)
  }

  /** Days in a row, less their rank, all give the same date: one `run`. */
  private figures(today: string, monday: string) {
    return this.database.db.execute<Figures>(sql`
      with ranked as (
        select habit_id, day,
               day - (row_number() over (partition by habit_id order by day))::int as run
          from ${habitDaysTable}
         where day <= ${today}::date
      ), runs as (
        select habit_id, max(day) as last, count(*)::int as length
          from ranked
         group by habit_id, run
      )
      select habit_id as id, max(length) as best,
             coalesce(max(length) filter (where last >= ${today}::date - 1), 0) as streak,
             (select array_agg(day::text)
                from ranked
               where ranked.habit_id = runs.habit_id
                 and day >= ${monday}::date) as week
        from runs
       group by habit_id`)
  }

  async create({ name }: WriteHabitDto): Promise<void> {
    await this.database.db.insert(habitsTable).values({ name })
  }

  async rename(id: string, { name }: WriteHabitDto): Promise<void> {
    const changed = await this.database.db
      .update(habitsTable)
      .set({ name })
      .where(eq(habitsTable.id, id))
      .returning({ id: habitsTable.id })
    if (!changed.length) throw notFound()
  }

  async remove(id: string): Promise<void> {
    const removed = await this.database.db
      .delete(habitsTable)
      .where(eq(habitsTable.id, id))
      .returning({ id: habitsTable.id })
    if (!removed.length) throw notFound()
  }

  /** Kept twice, a day counts once. */
  async keep({ id, day }: HabitDayDto): Promise<void> {
    if (!isPast(day)) throw new BadRequestException('Not a day gone by')
    await this.exists(id)
    await this.database.db
      .insert(habitDaysTable)
      .values({ habitId: id, day })
      .onConflictDoNothing()
  }

  async forget({ id, day }: HabitDayDto): Promise<void> {
    if (!isPast(day)) throw new BadRequestException('Not a day gone by')
    await this.exists(id)
    await this.database.db
      .delete(habitDaysTable)
      .where(and(eq(habitDaysTable.habitId, id), eq(habitDaysTable.day, day)))
  }

  private async exists(id: string): Promise<void> {
    const [habit] = await this.database.db
      .select({ id: habitsTable.id })
      .from(habitsTable)
      .where(eq(habitsTable.id, id))
    if (!habit) throw notFound()
  }
}

const notFound = () => new NotFoundException('Habit not found')

/** A real date, today included wherever the user is. */
function isPast(day: string): boolean {
  const time = Date.parse(day)
  return (
    !Number.isNaN(time) &&
    isoDay(time) === day &&
    time <= Date.now() + EARLIEST_CLOCK
  )
}
