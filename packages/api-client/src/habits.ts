import type { HabitBoardDto, HabitDto } from './generated'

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
    this.set({ board: { ...board, habits } })
  }

  private set(change: Partial<HabitsState>): void {
    this.state = { ...this.state, ...change }
    for (const listener of this.listeners) listener()
  }
}

/** « 12 jours de suite ». */
export function streakName(days: number): string {
  if (days === 0) return ''
  return days === 1 ? '1 jour' : `${days} jours de suite`
}

/** The figures under the habits. */
export function habitFigures({ habits, days }: HabitBoardDto) {
  const week = days.map((_, i) => habits.filter((h) => h.week[i]).length)
  return {
    week,
    total: week.reduce((sum, day) => sum + day, 0),
    best: Math.max(0, ...habits.map(({ best }) => best)),
  }
}
