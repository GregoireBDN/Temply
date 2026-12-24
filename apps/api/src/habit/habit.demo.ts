import { Injectable, type OnModuleInit } from '@nestjs/common'
import { DemoService } from '#/auth'
import { DatabaseService } from '#/database/database.service'
import { habitDaysTable, habitsTable } from './habit.schema'

const DAY = 24 * 60 * 60 * 1000
const HISTORY_IN_DAYS = 120

/** Kept today or not, how long the streak is, then one day missed in so many. */
const HABITS: [name: string, today: boolean, streak: number, gap: number][] = [
  ['Boire un grand verre d’eau', true, 34, 9],
  ['Marcher 20 minutes', true, 12, 5],
  ['Lire dix pages', false, 6, 4],
  ['Méditer', false, 0, 3],
  ['Se coucher avant 23 h', true, 3, 2],
]

/** The days a habit was kept, counted back from today. */
export function demoDays(today: boolean, streak: number, gap: number) {
  const last = today ? 0 : 1
  return Array.from({ length: HISTORY_IN_DAYS }, (_, ago) => ago).filter(
    (ago) =>
      ago >= last &&
      (ago < last + streak || (ago > last + streak && ago % gap !== 0)),
  )
}

/** What the demo account shows of the habits. */
@Injectable()
export class HabitDemo implements OnModuleInit {
  constructor(
    private readonly demo: DemoService,
    private readonly database: DatabaseService,
  ) {}

  onModuleInit(): void {
    this.demo.fillWith(async () => {
      const { db } = this.database
      const now = Date.now()
      const rows = HABITS.map(([name], place) => ({
        id: crypto.randomUUID(),
        name,
        // Their order on the screen.
        createdAt: new Date(now - HISTORY_IN_DAYS * DAY + place),
      }))
      await db.insert(habitsTable).values(rows)
      await db.insert(habitDaysTable).values(
        HABITS.flatMap(([, ...rhythm], place) =>
          demoDays(...rhythm).map((ago) => ({
            habitId: rows[place].id,
            day: new Date(now - ago * DAY).toISOString().slice(0, 10),
          })),
        ),
      )
    })
  }
}
