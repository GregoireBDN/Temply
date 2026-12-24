import { byDay } from '@temply/api-client'
import type { NoteDto } from '@temply/api-client'
import {
  AddButton,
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
import { useNotes } from '@/lib/notes'
import type { NoteState } from '@/lib/notes'

/**
 * The example of a whole list: search, tick off, open to change, slide to
 * erase, pull to refresh. Copy it for what your app is about.
 */
export default function NotesScreen() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [state, setState] = useState<NoteState>('open')
  const notes = useNotes({ search, state })
  const { items, summary, failed } = notes
  const searching = search.trim() !== ''
  const nothing = state === 'done' ? 'Aucune note faite' : 'Rien à faire'

  const erase = (note: NoteDto) =>
    Alert.alert('Effacer cette note ?', note.text, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Effacer',
        style: 'destructive',
        onPress: () => void notes.remove(note),
      },
    ])

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <AddButton
              label="Nouvelle note"
              onPress={() => router.push('/notes/write')}
            />
          ),
          headerSearchBarOptions: {
            placeholder: 'Chercher',
            onChangeText: ({ nativeEvent }) => setSearch(nativeEvent.text),
            onCancelButtonPress: () => setSearch(''),
          },
        }}
      />
      <RowList
        sections={byDay(items ?? [], (note) =>
          state === 'done' && !searching
            ? (note.doneAt ?? note.createdAt)
            : note.createdAt,
        )}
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
              checked={note.doneAt !== null}
              onChange={(done) => void notes.tick(note, done)}
              onOpen={() =>
                router.push({
                  pathname: '/notes/write',
                  params: { id: note.id, text: note.text },
                })
              }
            />
          </SwipeRow>
        )}
        header={
          <View style={{ gap: space.md }}>
            {searching ? null : (
              <Segmented
                label="Notes à montrer"
                options={[
                  { value: 'open', label: 'À faire', count: summary?.open },
                  { value: 'done', label: 'Faites', count: summary?.done },
                ]}
                value={state}
                onChange={setState}
              />
            )}
            {failed && items ? (
              <Notice tone="error">Les notes ne sont pas à jour.</Notice>
            ) : null}
          </View>
        }
        empty={
          items ? (
            <EmptyState title={searching ? 'Aucune note trouvée' : nothing} />
          ) : failed ? (
            <EmptyState
              title="Notes indisponibles"
              action={
                <Button onPress={() => void notes.reload()}>Réessayer</Button>
              }
            />
          ) : (
            <SkeletonList rows={6} />
          )
        }
      />
    </>
  )
}
