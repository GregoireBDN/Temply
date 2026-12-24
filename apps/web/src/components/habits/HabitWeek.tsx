import { habitFigures } from '@temply/api-client'
import type { HabitBoardDto } from '@temply/api-client'
import { BarChart, surface } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

/** What was kept this week, day by day, and the longest streak ever. */
export function HabitWeek({ board }: { board: HabitBoardDto }) {
  const { week, total, best } = habitFigures(board)
  const { today } = board
  return (
    <section className={cn(surface, 'p-[20px]')}>
      <h2 className="text-[17px] font-normal tracking-normal text-muted-foreground">
        Cette semaine
      </h2>
      <p className="mt-[2px] flex flex-wrap items-center gap-x-[14px] gap-y-[6px]">
        <span className="text-[56px] leading-none font-semibold tracking-[-0.04em]">
          {total}
        </span>
        {best > 1 && (
          <span className="rounded-full bg-primary/12 px-[11px] py-[3px] text-[15px] font-semibold text-primary">
            Record : {best} jours de suite
          </span>
        )}
      </p>
      <BarChart
        aria-label="Habitudes faites, par jour"
        className="mt-[22px]"
        bars={DAYS.map((label, day) => ({
          label: day === today ? 'Auj.' : label,
          value: week[day] ?? 0,
          state: day === today ? 'current' : day > today ? 'ahead' : undefined,
        }))}
      />
    </section>
  )
}
