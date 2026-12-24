import type { HabitBoardDto, HabitDto } from './generated'

/** The length of « 2026-01 ». */
const MONTH = 7

export interface HabitsState {
  /** `undefined` until the first answer. */
  board?: HabitBoardDto
  /** The last read failed; `board` is then the one of the read before. */
  failed: boolean
}

interface Calls {
  read: () => Promise<HabitBoardDto | undefined>
  /** Tells whether it was saved. */
  save: (id: string, day: string, kept: boolean) => Promise<boolean>
}

/**
 * The habits of the screen, for the web and the mobile app alike: read it with
 * `useSyncExternalStore`. A tick shows at once; its streak comes with the
 * answer, once the last tick is saved.
 */
export class HabitStore {
  private state: HabitsState = { failed: false }
  private readonly listeners = new Set<() => void>()
  private latest = 0
  private saving = 0

  constructor(private readonly calls: Calls) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  getState = () => this.state

  reload = async (): Promise<void> => {
    const turn = ++this.latest
    const board = await this.calls.read().catch(() => undefined)
    // An older answer, or one that a tick has overtaken, would undo it.
    if (turn !== this.latest || this.saving) return
    this.set(board ? { board, failed: false } : { failed: true })
  }

  /** `day` is a place in the week. Tells whether it was saved. */
  tick = async (id: string, day: number, kept: boolean): Promise<boolean> => {
    const date = this.state.board?.days[day]
    if (!date) return false
    this.mark(id, day, kept)
    this.saving++
    const saved = await this.calls.save(id, date, kept).catch(() => false)
    this.saving--
    if (!saved) this.mark(id, day, !kept)
    if (!this.saving) await this.reload()
    return saved
  }

  private mark(id: string, day: number, kept: boolean): void {
    const { board } = this.state
    if (!board) return
    const mark = (habit: HabitDto) => ({
      ...habit,
      week: habit.week.map((before, i) => (i === day ? kept : before)),
    })
    const habits = board.habits.map((habit) =>
      habit.id === id ? mark(habit) : habit,
    )
    this.set({ board: { ...board, habits, month: monthOf(board, day, kept) } })
  }

  private set(change: Partial<HabitsState>): void {
    this.state = { ...this.state, ...change }
    for (const listener of this.listeners) listener()
  }
}

/** The month with one habit more, or less, on this day of the week. */
function monthOf(
  { days, today, month }: HabitBoardDto,
  day: number,
  kept: boolean,
) {
  const [date, now] = [days[day] ?? '', days[today] ?? '']
  const sameMonth = date.slice(0, MONTH) === now.slice(0, MONTH)
  if (!sameMonth) return month
  const place = Number(date.slice(MONTH + 1)) - 1
  return month.map((count, i) =>
    i === place ? count + (kept ? 1 : -1) : count,
  )
}

/** « 12 jours de suite ». */
export function streakName(days: number): string {
  if (days === 0) return ''
  return days === 1 ? '1 jour' : `${days} jours de suite`
}

export interface MonthDay {
  date: number
  /** Among the habits of today: none kept, some, most of them, or all. */
  level: 0 | 1 | 2 | 3
  /** `ahead` has not happened yet. */
  state: 'past' | 'today' | 'ahead'
  kept: number
}

const DAYS_OF_WEEK = 7
const HALF = 0.5

function levelOf(share: number): MonthDay['level'] {
  if (share === 0) return 0
  if (share >= 1) return 3
  return share > HALF ? 2 : 1
}

/** The calendar under the habits. */
export function habitMonth({ days, today, month, habits }: HabitBoardDto) {
  const now = new Date(`${days[today] ?? days[0]}T00:00:00Z`)
  const date = now.getUTCDate()
  const cells = month.map((kept, i): MonthDay => ({
    date: i + 1,
    kept,
    level: levelOf(kept / Math.max(1, habits.length)),
    state: i + 1 === date ? 'today' : i + 1 > date ? 'ahead' : 'past',
  }))
  // From the 1st, back to the Monday before it.
  const place = today - (date - 1)
  const blanks = ((place % DAYS_OF_WEEK) + DAYS_OF_WEEK) % DAYS_OF_WEEK
  return {
    name: now.toLocaleDateString('fr-FR', { month: 'long', timeZone: 'UTC' }),
    /** Weeks from Monday to Sunday; `undefined` outside the month. */
    weeks: weeksOf([
      ...Array.from({ length: blanks }, () => undefined),
      ...cells,
    ]),
    best: Math.max(0, ...habits.map((habit) => habit.best)),
  }
}

function weeksOf(cells: (MonthDay | undefined)[]) {
  return Array.from(
    { length: Math.ceil(cells.length / DAYS_OF_WEEK) },
    (_, week) =>
      Array.from(
        { length: DAYS_OF_WEEK },
        (__, day) => cells[week * DAYS_OF_WEEK + day],
      ),
  )
}
