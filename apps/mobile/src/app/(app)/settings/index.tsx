import {
  profileControllerRemove,
  profileControllerUpdate,
} from '@temply/api-client'
import {
  Button,
  List,
  ListRow,
  Notice,
  Screen,
  Segmented,
  Switch,
  Text,
  haptics,
  space,
} from '@temply/ui-native'
import type { ThemeMode } from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Alert, View } from 'react-native'
import { useSession } from '@/lib/session'
import { useVibrations } from '@/lib/vibrations'

const HTTP_FORBIDDEN = 403

const THEMES: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
  { value: 'auto', label: 'Système' },
]

export default function SettingsScreen() {
  const { user, signOut, reload } = useSession()
  const router = useRouter()
  const [vibrations, setVibrations] = useVibrations()
  const [error, setError] = useState<string>()
  if (!user) return null

  async function changeTheme(theme: ThemeMode) {
    const { data } = await profileControllerUpdate({ body: { theme } })
    setError(data ? undefined : 'Le thème n’a pas pu être enregistré.')
    if (data) await reload()
    else haptics.error()
  }

  async function deleteAccount() {
    const { response } = await profileControllerRemove()
    if (response?.ok) return signOut()
    // The person closed « Est-ce bien vous ? ».
    if (response?.status === HTTP_FORBIDDEN) return
    haptics.error()
    setError('Le compte n’a pas pu être supprimé. Réessayez.')
  }

  function confirmDeletion() {
    Alert.alert(
      'Supprimer votre compte ?',
      'Vos données seront effacées. Cette action est définitive.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => void deleteAccount(),
        },
      ],
    )
  }

  return (
    <Screen>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <List title="Compte">
        <ListRow
          label="Nom"
          value={user.name}
          onPress={() => router.push('/settings/name')}
        />
        <ListRow label="Email" value={user.email} />
        <ListRow
          label="Appareils"
          onPress={() => router.push('/settings/devices')}
        />
      </List>
      <View style={{ gap: space.sm }}>
        <Text
          variant="label"
          tone="muted"
          style={{ paddingHorizontal: space.lg }}
        >
          Apparence
        </Text>
        <Segmented
          label="Apparence"
          options={THEMES}
          value={user.theme}
          onChange={(theme) => void changeTheme(theme)}
        />
      </View>
      <List title="Préférences">
        <ListRow
          label="Notifications"
          onPress={() => router.push('/settings/notifications')}
        />
        <ListRow
          label="Vibrations"
          trailing={
            <Switch
              label="Vibrations"
              value={vibrations}
              onValueChange={setVibrations}
            />
          }
        />
      </List>
      <View style={{ gap: space.sm }}>
        <Button variant="secondary" onPress={signOut}>
          Se déconnecter
        </Button>
        <Button variant="destructive" onPress={confirmDeletion}>
          Supprimer mon compte
        </Button>
      </View>
    </Screen>
  )
}
