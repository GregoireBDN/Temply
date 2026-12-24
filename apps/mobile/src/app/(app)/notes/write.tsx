import { noteControllerCreate, noteControllerUpdate } from '@temply/api-client'
import { Button, Sheet, TextField } from '@temply/ui-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'

const MAX_LENGTH = 2000

/** Writes a new note, or changes the one whose `id` and `text` it is given. */
export default function WriteNoteSheet() {
  const router = useRouter()
  const { id, text: before = '' } = useLocalSearchParams<{
    id?: string
    text?: string
  }>()
  const [text, setText] = useState(before)
  const [error, setError] = useState<string>()
  const ready = text.trim() !== '' && text.trim() !== before

  async function save() {
    const body = { text: text.trim() }
    const { data } = id
      ? await noteControllerUpdate({ path: { id }, body })
      : await noteControllerCreate({ body })
    if (data) router.back()
    else setError('La note n’a pas été enregistrée.')
    return Boolean(data)
  }

  return (
    <Sheet title={id ? 'Note' : 'Nouvelle note'}>
      <TextField
        label="Texte"
        autoFocus
        maxLength={MAX_LENGTH}
        value={text}
        onChangeText={setText}
        error={error}
      />
      <Button disabled={!ready} onPress={save}>
        {id ? 'Enregistrer' : 'Ajouter'}
      </Button>
    </Sheet>
  )
}
