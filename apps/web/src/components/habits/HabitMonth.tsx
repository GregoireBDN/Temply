import { habitMonth } from '@temply/api-client'
import type { HabitBoardDto, MonthDay } from '@temply/api-client'
import { surface } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'

const DAYS = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
]

const LEVELS = [
  'bg-muted text-muted-foreground',
  'bg-primary/18',
  'bg-primary/40',
  'bg-primary text-primary-foreground',
]

/** This month: the more habits kept on a day, the stronger its colour. */
export function HabitMonth({ board }: { board: HabitBoardDto }) {
  const { name, weeks, best } = habitMonth(board)
  return (
    <section className={cn(surface, 'p-[20px]')}>
      <div className="mb-[14px] flex flex-wrap items-baseline justify-between gap-x-[12px]">
        <h2 className="text-[19px] font-semibold first-letter:uppercase">
          {name}
        </h2>
        {best > 1 && (
          <p className="text-[15px] text-muted-foreground">
            Record : {best} jours
          </p>
        )}
      </div>
      <table className="w-full table-fixed border-separate border-spacing-[3px] text-center tabular-nums sm:border-spacing-[4px]">
        <caption className="sr-only">Habitudes faites chaque jour</caption>
        <thead>
          <tr>
            {DAYS.map((day) => (
              <th
                key={day}
                abbr={day}
                className="pb-[2px] text-[14px] font-normal text-muted-foreground"
              >
                {day[0]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, i) => (
            <tr key={i}>
              {week.map((day, place) => (
                <td key={place} className="p-0">
                  {day && <Day day={day} />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function Day({ day: { date, level, state, kept } }: { day: MonthDay }) {
  const ahead = state === 'ahead'
  return (
    <span
      aria-current={state === 'today' ? 'date' : undefined}
      className={cn(
        'flex h-[40px] items-center justify-center rounded-[12px] text-[15px] font-medium sm:h-[48px]',
        ahead ? 'text-muted-foreground/60' : LEVELS[level],
        state === 'today' &&
          'ring-2 ring-primary ring-offset-2 ring-offset-card',
      )}
    >
      {date}
      {!ahead && <span className="sr-only"> : {kept}</span>}
    </span>
  )
}
