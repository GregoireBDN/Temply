import { profileControllerRemove } from '@temply/api-client'
import { Line, LineAction } from '@temply/ui-native'
import { confirmThen, succeeded } from '@/lib/refusals'
import { useSession } from '@/lib/session'

/** How old the account is, and its end. */
export function AccountLine({ createdAt }: { createdAt: string }) {
  const { signOut } = useSession()
  const since = new Date(createdAt).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  async function remove() {
    const answer = await profileControllerRemove()
    if (succeeded(answer, 'Le compte n’a pas été supprimé')) await signOut()
  }

  return (
    <Line
      label="Créé le"
      action={
        <LineAction
          label="Supprimer mon compte"
          onPress={() =>
            confirmThen(
              {
                title: 'Supprimer votre compte ?',
                message:
                  'Toutes vos données seront effacées, sans retour possible.',
                action: 'Supprimer mon compte',
              },
              remove,
            )
          }
        >
          Supprimer
        </LineAction>
      }
    >
      {since}
    </Line>
  )
}
