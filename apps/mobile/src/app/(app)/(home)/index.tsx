import { Button, Card, EmptyState, Screen, Text } from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { useUser } from '@/lib/session'

/** The first screen of the new app: replace it with yours. */
export default function HomeScreen() {
  const user = useUser()
  const router = useRouter()
  return (
    <Screen>
      {user && !user.emailVerifiedAt ? (
        <Card>
          <Text variant="label">Confirmez votre email</Text>
          <Text tone="muted">
            Un code vous a été envoyé. L’app marche aussi sans.
          </Text>
          <Button
            variant="secondary"
            onPress={() => router.push('/confirm-email')}
          >
            Entrer le code
          </Button>
        </Card>
      ) : null}
      <EmptyState
        title={`Bonjour ${user?.name ?? ''}`.trim()}
        description="Votre app commence ici."
      />
    </Screen>
  )
}
