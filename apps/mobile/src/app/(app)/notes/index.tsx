import type { NoteDto } from '@temply/api-client'
import {
  Button,
  CheckRow,
  EmptyState,
  Notice,
  RowList,
  Segmented,
  SkeletonList,
  SwipeRow,
  space,
} from '@temply/ui-native'
import { Stack, useRouter } from 'expo-router'
import { useState } from 'react'
import { Alert, View } from 'react-native'
import { SORTS, STATES, useNotes } from '@/lib/notes'
import type { NoteSort, NoteState } from '@/lib/notes'

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

/**
 * The example of a whole list: search, filter, sort, tick off, slide to erase,
 * pull to refresh. Copy it for what your app is about.
 */
export default function NotesScreen() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [state, setState] = useState<NoteState>('all')
  const [sort, setSort] = useState<NoteSort>('newest')
  const notes = useNotes({ search, state, sort })
  const narrowed = search.trim() !== '' || state !== 'all'

  const erase = (note: NoteDto) =>
    Alert.alert('Effacer cette note ?', note.text, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Effacer',
        style: 'destructive',
        onPress: () => void notes.remove(note),
      },
    ])
  const chooseSort = () =>
    Alert.alert(
      'Trier les notes',
      undefined,
      SORTS.map(({ value, label }) => ({
        text: label,
        onPress: () => setSort(value),
      })),
      { cancelable: true },
    )

  return (
    <>
      <Stack.Screen
        options={{
          headerSearchBarOptions: {
            placeholder: 'Chercher',
            hideWhenScrolling: false,
            onChangeText: ({ nativeEvent }) => setSearch(nativeEvent.text),
            onCancelButtonPress: () => setSearch(''),
          },
        }}
      />
      <RowList
        rows={notes.items ?? []}
        onRefresh={notes.reload}
        onEnd={() => void notes.more()}
        renderRow={(note) => (
          <SwipeRow
            action="Effacer"
            actionLabel={`Effacer ${note.text}`}
            onAction={() => erase(note)}
          >
            <CheckRow
              label={note.text}
              note={day(note.createdAt)}
              checked={note.doneAt !== null}
              onChange={(done) => void notes.tick(note, done)}
            />
          </SwipeRow>
        )}
        header={
          <View style={{ gap: space.md }}>
            <Button onPress={() => router.push('/notes/new')}>
              Nouvelle note
            </Button>
            <Segmented
              label="Montrer"
              options={STATES}
              value={state}
              onChange={setState}
            />
            <Button variant="ghost" onPress={chooseSort}>
              {`Trier : ${SORTS.find(({ value }) => value === sort)?.label}`}
            </Button>
            {notes.failed && notes.items ? (
              <Notice tone="error">Les notes ne sont pas à jour.</Notice>
            ) : null}
          </View>
        }
        empty={
          notes.items ? (
            <EmptyState
              title={narrowed ? 'Aucune note ne correspond' : 'Aucune note'}
            />
          ) : notes.failed ? (
            <EmptyState
              title="Notes indisponibles"
              action={<Button onPress={notes.reload}>Réessayer</Button>}
            />
          ) : (
            <SkeletonList rows={6} />
          )
        }
      />
    </>
  )
}
