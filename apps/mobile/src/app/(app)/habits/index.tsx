import { streakName } from '@temply/api-client'
import type { HabitDto } from '@temply/api-client'
import {
  AddButton,
  Button,
  CheckRow,
  EmptyState,
  List,
  Screen,
  SkeletonList,
  SwipeRow,
} from '@temply/ui-native'
import { Stack, useRouter } from 'expo-router'
import { Alert } from 'react-native'
import { HabitMonth } from '@/components/habits/habit-month'
import { useHabits } from '@/components/habits/habits-provider'
import { WeekDots } from '@/components/habits/week-dots'

/** The example app: habits to tick each day, their streaks, their month. */
export default function HabitsScreen() {
  const router = useRouter()
  const add = () => router.push('/habits/write')
  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <AddButton label="Nouvelle habitude" onPress={add} />
          ),
        }}
      />
      <Content
        onAdd={add}
        onOpen={({ id }) =>
          router.push({ pathname: '/habits/write', params: { id } })
        }
      />
    </Screen>
  )
}

function Content({
  onAdd,
  onOpen,
}: {
  onAdd: () => void
  onOpen: (habit: HabitDto) => void
}) {
  const { board, failed, reload, tick, remove } = useHabits()
  if (!board)
    return failed ? (
      <EmptyState
        title="Habitudes indisponibles"
        action={<Button onPress={() => void reload()}>Réessayer</Button>}
      />
    ) : (
      <SkeletonList rows={5} />
    )
  if (board.habits.length === 0)
    return (
      <EmptyState
        title="Aucune habitude"
        action={<Button onPress={onAdd}>Ajouter une habitude</Button>}
      />
    )

  const { today } = board
  const erase = (habit: HabitDto) =>
    Alert.alert('Effacer cette habitude ?', habit.name, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Effacer',
        style: 'destructive',
        onPress: () => void remove(habit),
      },
    ])
  return (
    <>
      <List>
        {board.habits.map((habit) => (
          <SwipeRow
            key={habit.id}
            action="Effacer"
            actionLabel={`Effacer ${habit.name}`}
            onAction={() => erase(habit)}
          >
            <CheckRow
              repeats
              label={habit.name}
              note={streakName(habit.streak)}
              drawing={<WeekDots week={habit.week} today={today} />}
              checked={habit.week[today] ?? false}
              onChange={(kept) => void tick(habit, today, kept)}
              onOpen={() => onOpen(habit)}
            />
          </SwipeRow>
        ))}
      </List>
      <HabitMonth board={board} />
    </>
  )
}
