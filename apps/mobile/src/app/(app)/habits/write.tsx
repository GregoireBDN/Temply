import { Button, Sheet, TextField } from '@temply/ui-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { DayButtons } from '@/components/habits/day-buttons'
import { useHabits } from '@/components/habits/habits-provider'

const MAX_LENGTH = 60

/** Names a new habit, or changes the one given and its days of this week. */
export default function WriteHabitSheet() {
  const router = useRouter()
  const { id } = useLocalSearchParams<{ id?: string }>()
  const { board, tick, write } = useHabits()
  const habit = board?.habits.find((one) => one.id === id)
  const [name, setName] = useState(habit?.name ?? '')
  const [error, setError] = useState<string>()
  const ready = name.trim() !== '' && name.trim() !== habit?.name

  async function save() {
    const saved = await write(name.trim(), id)
    if (saved) router.back()
    else setError('L’habitude n’a pas été enregistrée.')
    return saved
  }

  return (
    <Sheet title={id ? 'Habitude' : 'Nouvelle habitude'}>
      <TextField
        label="Nom"
        // A habit is mostly opened for its days: no keyboard over them.
        autoFocus={!id}
        maxLength={MAX_LENGTH}
        value={name}
        onChangeText={setName}
        error={error}
      />
      {habit && board ? (
        <DayButtons
          week={habit.week}
          today={board.today}
          onTick={(day, kept) => void tick(habit, day, kept)}
        />
      ) : null}
      <Button disabled={!ready} onPress={save}>
        {id ? 'Enregistrer' : 'Ajouter'}
      </Button>
    </Sheet>
  )
}
