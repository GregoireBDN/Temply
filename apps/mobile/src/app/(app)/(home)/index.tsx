import { EmptyState, Notice, Screen } from '@temply/ui-native'
import { useUser } from '@/lib/session'

/** The first screen of the new app: replace it with yours. */
export default function HomeScreen() {
  const user = useUser()
  return (
    <Screen>
      {user && !user.emailVerifiedAt ? (
        <Notice>
          Vous êtes bien connecté. Pensez à confirmer votre email avec le lien
          reçu : l’app marche aussi sans.
        </Notice>
      ) : null}
      <EmptyState
        title={`Bonjour ${user?.name ?? ''}`.trim()}
        description="Votre app commence ici."
      />
    </Screen>
  )
}
