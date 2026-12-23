import { EmptyState, Notice, Screen } from '@temply/ui-native'
import { useUser } from '@/lib/session'

/** The first screen of the new app: replace it with yours. */
export default function HomeScreen() {
  const user = useUser()
  return (
    <Screen>
      {user && !user.emailVerifiedAt ? (
        <Notice tone="warning">
          Vérifiez votre email : un lien vous a été envoyé.
        </Notice>
      ) : null}
      <EmptyState
        title={`Bonjour ${user?.name ?? ''}`.trim()}
        description="Votre app commence ici."
      />
    </Screen>
  )
}
