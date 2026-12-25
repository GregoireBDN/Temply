import { profileControllerUpdate } from '@temply/api-client'
import type { UserDto } from '@temply/api-client'
import { Line, LineAction, LineInput } from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { succeeded } from '@/lib/refusals'
import { useSession } from '@/lib/session'

/** The name, changed where it stands. */
export function NameLine({ name }: { name: string }) {
  const { reload } = useSession()
  /** What is being typed; `undefined` when the name is only read. */
  const [draft, setDraft] = useState<string>()
  const typed = draft?.trim()

  async function save() {
    if (!typed) return
    if (typed === name) return setDraft(undefined)
    const answer = await profileControllerUpdate({ body: { name: typed } })
    if (!succeeded(answer, 'Le nom n’a pas été enregistré')) return false
    await reload()
    setDraft(undefined)
    return true
  }

  if (draft === undefined)
    return (
      <Line
        label="Nom"
        action={
          <LineAction label="Modifier le nom" onPress={() => setDraft(name)}>
            Modifier
          </LineAction>
        }
      >
        {name}
      </Line>
    )
  return (
    <Line
      label="Nom"
      action={
        <LineAction disabled={!typed} onPress={save}>
          Enregistrer
        </LineAction>
      }
    >
      <LineInput
        label="Nom"
        value={draft}
        onChangeText={setDraft}
        onBlur={() => typed === name && setDraft(undefined)}
        onSubmitEditing={() => void save()}
        returnKeyType="done"
        autoFocus
        autoComplete="name"
        textContentType="name"
      />
    </Line>
  )
}

export function EmailLine({ user }: { user: UserDto }) {
  const router = useRouter()
  const verified = Boolean(user.emailVerifiedAt)
  return (
    <Line
      label={verified ? 'Email vérifié' : 'Email à confirmer'}
      action={
        verified ? null : (
          <LineAction onPress={() => router.push('/settings/confirm-email')}>
            Entrer le code
          </LineAction>
        )
      }
    >
      {user.email}
    </Line>
  )
}
