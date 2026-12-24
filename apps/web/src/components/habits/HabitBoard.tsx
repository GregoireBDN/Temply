import type { HabitDto } from '@temply/api-client'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Skeleton,
  surface,
} from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'
import { CalendarCheckIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Screen } from '#/components/Screen'
import { HabitDialog } from './HabitDialog'
import { HabitRow } from './HabitRow'
import { HabitMonth } from './HabitMonth'
import { useHabits } from './use-habits'

/** The example app: habits to tick each day, their streaks, their month. */
export function HabitBoard() {
  const habits = useHabits()
  const [open, setOpen] = useState<string>()
  const [erasing, setErasing] = useState<HabitDto>()
  const { board } = habits
  // By its id: a day ticked in the panel shows there too.
  const opened = board?.habits.find(({ id }) => id === open)

  return (
    <>
      <Screen
        title="Habitudes"
        action={
          <Button
            iconOnly
            aria-label="Nouvelle habitude"
            onClick={() => setOpen('new')}
            className="size-[44px] rounded-full"
          >
            <PlusIcon className="size-[24px]" />
          </Button>
        }
      >
        <Content
          habits={habits}
          onOpen={({ id }) => setOpen(id)}
          onAdd={() => setOpen('new')}
        />
      </Screen>
      {(opened || open === 'new') && (
        <HabitDialog
          habit={opened}
          today={board?.today ?? 0}
          onClose={() => setOpen(undefined)}
          onSave={(name) => habits.write(name, opened)}
          onTick={(day, kept) => opened && void habits.tick(opened, day, kept)}
          onErase={() => {
            setErasing(opened)
            setOpen(undefined)
          }}
        />
      )}
      <ConfirmDialog
        open={erasing !== undefined}
        onOpenChange={(next) => !next && setErasing(undefined)}
        onConfirm={async () => {
          if (erasing) await habits.remove(erasing)
          setErasing(undefined)
        }}
        title="Effacer cette habitude ?"
        description=""
        confirmLabel="Effacer"
        variant="danger"
      />
    </>
  )
}

function Content({
  habits: { board, failed, reload, tick },
  onOpen,
  onAdd,
}: {
  habits: ReturnType<typeof useHabits>
  onOpen: (habit: HabitDto) => void
  onAdd: () => void
}) {
  if (!board)
    return failed ? (
      <ErrorState
        title="Habitudes indisponibles"
        action={
          <Button variant="secondary" onClick={reload}>
            Réessayer
          </Button>
        }
      />
    ) : (
      <div aria-hidden className="space-y-6">
        <Skeleton className="h-[360px] rounded-[20px]" />
        <Skeleton className="h-[262px] rounded-[20px]" />
      </div>
    )
  if (board.habits.length === 0)
    return (
      <EmptyState
        icon={<CalendarCheckIcon />}
        title="Aucune habitude"
        action={
          <Button size="xl" onClick={onAdd}>
            Ajouter une habitude
          </Button>
        }
        className={cn(surface, 'min-h-[316px]')}
      />
    )
  return (
    <>
      <ul className={cn(surface, 'divide-y divide-border')}>
        {board.habits.map((habit) => (
          <HabitRow
            key={habit.id}
            habit={habit}
            today={board.today}
            onTick={(kept) => void tick(habit, board.today, kept)}
            onOpen={() => onOpen(habit)}
          />
        ))}
      </ul>
      <HabitMonth board={board} />
    </>
  )
}
