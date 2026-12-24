import { Link } from '@tanstack/react-router'
import {
  BarChart,
  Button,
  EmptyState,
  ErrorState,
  Skeleton,
  surface,
} from '@temply/ui'
import type { NoteSummaryDto } from '@temply/api-client'
import { cn } from '@temply/ui/lib/utils'
import { NotebookPenIcon } from 'lucide-react'
import { ROUTES } from '#/lib/routes'
import { useNoteSummary } from './use-note-summary'

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

/** Against last week up to the same hour: an unfinished week is not « less ». */
function compared(now: number, before: number) {
  if (now === before) return 'Autant que la semaine dernière'
  const gap = Math.abs(now - before)
  return `${gap} de ${now > before ? 'plus' : 'moins'} que la semaine dernière`
}

/** The example of a dashboard: one figure, its days, then what is left. */
export function NoteDashboard() {
  const { summary, failed, reload } = useNoteSummary()
  if (failed && !summary)
    return (
      <ErrorState
        title="Notes indisponibles"
        action={
          <Button variant="secondary" onClick={reload}>
            Réessayer
          </Button>
        }
      />
    )
  if (!summary)
    return (
      <div aria-hidden className="grid grid-cols-2 gap-[14px]">
        <Skeleton className="col-span-2 h-[316px] rounded-[20px]" />
        <Skeleton className="h-[106px] rounded-[20px]" />
        <Skeleton className="h-[106px] rounded-[20px]" />
      </div>
    )
  if (summary.open + summary.done === 0)
    return (
      <EmptyState
        icon={<NotebookPenIcon />}
        title="Aucune note"
        action={
          <Button size="xl" asChild>
            <Link to={ROUTES.notes}>Écrire une note</Link>
          </Button>
        }
        className={cn(surface, 'min-h-[316px]')}
      />
    )
  return (
    <div className="grid grid-cols-2 gap-[14px]">
      <Week summary={summary} />
      <Tile value={summary.open} label="à faire" />
      <Tile
        value={summary.waiting}
        label={
          summary.waiting > 1
            ? 'attendent depuis une semaine'
            : 'attend depuis une semaine'
        }
      />
    </div>
  )
}

function Week({
  summary: { week, today, lastWeek },
}: {
  summary: NoteSummaryDto
}) {
  const total = week.reduce((sum, day) => sum + day, 0)
  return (
    <section className={cn(surface, 'col-span-2 p-[20px]')}>
      <h2 className="text-[17px] font-normal tracking-normal text-muted-foreground">
        Notes faites cette semaine
      </h2>
      <p className="mt-[2px] flex flex-wrap items-center gap-x-[14px] gap-y-[6px]">
        <span className="text-[56px] leading-none font-semibold tracking-[-0.04em]">
          {total}
        </span>
        <span className="rounded-full bg-primary/12 px-[11px] py-[3px] text-[15px] font-semibold text-primary">
          {compared(total, lastWeek)}
        </span>
      </p>
      <BarChart
        aria-label="Notes faites, par jour"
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

function Tile({ value, label }: { value: number; label: string }) {
  return (
    <Link
      to={ROUTES.notes}
      className={cn(
        surface,
        'p-[18px] text-foreground no-underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
      )}
    >
      <span className="block text-[34px] leading-none font-semibold tracking-[-0.03em]">
        {value}
      </span>
      <span className="mt-[6px] block text-[16px] leading-tight text-muted-foreground">
        {label}
      </span>
    </Link>
  )
}
