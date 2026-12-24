import { byDay } from '@temply/api-client'
import type { NoteDto } from '@temply/api-client'
import { Button, EmptyState, ErrorState, Skeleton, surface } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'
import { NotebookPenIcon } from 'lucide-react'
import { NoteRow } from './NoteRow'
import type { Notes } from './use-notes'

/** The notes in one card per day, or what stands in their place. */
export function NoteDays({
  notes,
  date,
  empty,
  onOpen,
}: {
  notes: Notes
  /** The day a note is shown under. */
  date: 'createdAt' | 'doneAt'
  empty: string
  onOpen: (note: NoteDto) => void
}) {
  const { items, failed, reload, tick } = notes
  if (failed)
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
  if (!items)
    return (
      <div aria-hidden>
        <Skeleton className="mt-[20px] mb-[8px] ml-[4px] h-[24px] w-[110px]" />
        <Skeleton className="h-[182px] w-full rounded-[20px]" />
      </div>
    )
  if (items.length === 0)
    return (
      <EmptyState
        icon={<NotebookPenIcon />}
        title={empty}
        className="mt-[20px] min-h-[260px]"
      />
    )
  return byDay(items, (note) => note[date] ?? note.createdAt).map((day) => (
    <section key={day.title}>
      <h2 className="mt-[20px] mb-[8px] px-[4px] text-[16px] font-medium tracking-normal text-muted-foreground">
        {day.title}
      </h2>
      <ul className={cn(surface, 'py-[4px]')}>
        {day.rows.map((note) => (
          <NoteRow
            key={note.id}
            note={note}
            onTick={(done) => tick(note, done)}
            onOpen={() => onOpen(note)}
          />
        ))}
      </ul>
    </section>
  ))
}
