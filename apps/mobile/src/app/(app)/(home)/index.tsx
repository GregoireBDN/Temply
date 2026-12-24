import { Button, Card, Screen, Text } from '@temply/ui-native'
import { Stack, useRouter } from 'expo-router'
import { NoteDashboard } from '@/components/note-dashboard'
import { useUser } from '@/lib/session'

/** The first screen of the new app: replace it with yours. */
export default function HomeScreen() {
  const user = useUser()
  const router = useRouter()
  return (
    <Screen>
      <Stack.Screen
        options={{
          title: `Bonjour ${user?.name.split(' ')[0] ?? ''}`.trim(),
          headerBackTitle: 'Accueil',
        }}
      />
      {user && !user.emailVerifiedAt ? (
        <Card>
          <Text variant="label">Confirmez votre email</Text>
          <Button
            variant="secondary"
            onPress={() => router.push('/confirm-email')}
          >
            Entrer le code
          </Button>
        </Card>
      ) : null}
      <NoteDashboard />
    </Screen>
  )
}
