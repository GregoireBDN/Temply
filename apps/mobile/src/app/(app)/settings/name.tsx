import { profileControllerUpdate } from '@temply/api-client'
import { Button, Notice, Screen, TextField } from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { useSession } from '@/lib/session'

export default function NameScreen() {
  const { user, reload } = useSession()
  const router = useRouter()
  const [name, setName] = useState(user?.name ?? '')
  const [failed, setFailed] = useState(false)

  async function save() {
    const { data } = await profileControllerUpdate({
      body: { name: name.trim() },
    })
    setFailed(!data)
    if (!data) return false
    await reload()
    router.back()
    return true
  }

  return (
    <Screen>
      {failed ? (
        <Notice tone="error">Le nom n’a pas pu être enregistré.</Notice>
      ) : null}
      <TextField
        label="Nom"
        value={name}
        onChangeText={setName}
        autoFocus
        autoComplete="name"
        textContentType="name"
      />
      <Button
        disabled={!name.trim() || name.trim() === user?.name}
        onPress={save}
      >
        Enregistrer
      </Button>
    </Screen>
  )
}
