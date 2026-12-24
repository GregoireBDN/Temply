import { streakName } from '@temply/api-client'
import type { HabitDto } from '@temply/api-client'
import { Checkbox } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'

/** The circle keeps today, the rest opens the habit. */
export function HabitRow({
  habit: { name, week, streak },
  today,
  onTick,
  onOpen,
}: {
  habit: HabitDto
  today: number
  onTick: (kept: boolean) => void
  onOpen: () => void
}) {
  return (
    <li className="flex items-center gap-[4px]">
      <Checkbox
        aria-label={`Faite aujourd’hui : ${name}`}
        checked={week[today]}
        onCheckedChange={(checked) => onTick(checked === true)}
        className="ml-[16px] size-[30px] rounded-full border-2 border-muted-foreground/60 [&_svg]:size-[19px] [&_svg]:stroke-3"
      />
      <button
        type="button"
        aria-label={['Ouvrir', name, streakName(streak)]
          .filter(Boolean)
          .join(', ')}
        onClick={onOpen}
        className="min-h-[72px] min-w-0 flex-1 cursor-pointer rounded-[16px] py-[10px] pr-[4px] pl-[10px] text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <span className="line-clamp-2 text-[19px] leading-snug [overflow-wrap:anywhere]">
          {name}
        </span>
        <span className="mt-[4px] flex min-h-[22px] items-center flex-wrap gap-x-[8px] text-[15px] whitespace-nowrap text-muted-foreground">
          <span className="flex gap-[3px]">
            {week.map((kept, day) => (
              <span
                key={day}
                className={cn(
                  'size-[9px] rounded-full',
                  kept ? 'bg-primary' : 'bg-muted-foreground/30',
                  day > today && 'bg-muted-foreground/12',
                )}
              />
            ))}
          </span>
          {streakName(streak)}
        </span>
      </button>
    </li>
  )
}
