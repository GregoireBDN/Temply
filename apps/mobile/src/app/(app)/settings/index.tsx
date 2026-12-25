import { LineAction, List, Screen } from '@temply/ui-native'
import { Stack } from 'expo-router'
import {
  AccountLine,
  DeviceLines,
  EmailLine,
  NameLine,
  NotificationsLine,
  PasskeyLines,
  SecondFactorLines,
  ThemeLine,
  VibrationsLine,
} from '@/components/settings'
import { confirmThen } from '@/lib/refusals'
import { useSession } from '@/lib/session'

export default function SettingsScreen() {
  const { user, signOut } = useSession()
  if (!user) return null

  const leave = () =>
    confirmThen(
      { title: 'Se déconnecter ?', action: 'Se déconnecter' },
      signOut,
    )

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <LineAction onPress={leave}>Se déconnecter</LineAction>
          ),
        }}
      />
      <List title="Profil">
        <NameLine name={user.name} />
        <EmailLine user={user} />
      </List>
      <List title="Préférences">
        <ThemeLine theme={user.theme} />
        <NotificationsLine />
        <VibrationsLine />
      </List>
      <List title="Sécurité">
        <PasskeyLines />
        <SecondFactorLines />
      </List>
      <List title="Appareils">
        <DeviceLines />
      </List>
      <List title="Compte">
        <AccountLine createdAt={user.createdAt} />
      </List>
    </Screen>
  )
}
