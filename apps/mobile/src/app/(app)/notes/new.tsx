import { noteControllerCreate } from '@temply/api-client'
import { Button, Sheet, TextField } from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { useState } from 'react'

const MAX_LENGTH = 2000

export default function NewNoteSheet() {
  const router = useRouter()
  const [text, setText] = useState('')
  const [error, setError] = useState<string>()

  async function add() {
    const { data } = await noteControllerCreate({ body: { text: text.trim() } })
    if (data) router.back()
    else setError('La note n’a pas été ajoutée.')
    return Boolean(data)
  }

  return (
    <Sheet title="Nouvelle note">
      <TextField
        label="Note"
        placeholder="Une idée"
        autoFocus
        maxLength={MAX_LENGTH}
        value={text}
        onChangeText={setText}
        error={error}
      />
      <Button disabled={text.trim() === ''} onPress={add}>
        Ajouter
      </Button>
    </Sheet>
  )
}
