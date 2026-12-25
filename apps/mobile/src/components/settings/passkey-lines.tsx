import {
  passkeysControllerList,
  passkeysControllerRemove,
} from '@temply/api-client'
import type { PasskeyDto } from '@temply/api-client'
import { Line, LineAction, Rows } from '@temply/ui-native'
import { openBrowserAsync } from 'expo-web-browser'
import { useEffect, useState } from 'react'
import { SITE_SETTINGS, otherWays } from '@/lib/api'
import { confirmThen, succeeded } from '@/lib/refusals'
import { useSetting } from '@/lib/use-setting'
import { UnreadLine } from './line-states'

const HTTP_CONFLICT = 409

const read = () => passkeysControllerList()

const nameOf = ({ device }: PasskeyDto) => device ?? 'Passkey'
const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

/** The passkeys of the account; hidden when the site has none to offer. */
export function PasskeyLines() {
  const { data: passkeys, failed, load } = useSetting(read)
  const [offered, setOffered] = useState(false)

  useEffect(() => {
    void otherWays().then(({ passkey }) => setOffered(passkey))
  }, [])

  /** A passkey belongs to the site: it is made there. */
  async function add() {
    await openBrowserAsync(SITE_SETTINGS)
    await load()
  }

  async function remove({ id }: PasskeyDto) {
    const answer = await passkeysControllerRemove({ path: { id } })
    succeeded(
      answer,
      answer.response?.status === HTTP_CONFLICT
        ? 'C’est votre seul moyen de connexion'
        : 'La passkey n’a pas été supprimée',
    )
    await load()
  }

  if (!passkeys)
    return <UnreadLine label="Passkeys" failed={failed} onRetry={load} />
  return (
    <Rows>
      <Line
        label="Passkeys"
        action={
          offered ? (
            <LineAction label="Ajouter une passkey sur le site" onPress={add}>
              Ajouter
            </LineAction>
          ) : null
        }
      >
        {passkeys.length === 0 ? 'Aucune' : String(passkeys.length)}
      </Line>
      {passkeys.map((passkey) => (
        <Line
          key={passkey.id}
          label={`Passkey du ${dayOf(passkey.createdAt)}`}
          action={
            <LineAction
              label={`Supprimer ${nameOf(passkey)}`}
              onPress={() =>
                confirmThen(
                  {
                    title: 'Supprimer cette passkey ?',
                    message: 'Elle ne permettra plus de se connecter.',
                    action: 'Supprimer',
                  },
                  () => remove(passkey),
                )
              }
            >
              Supprimer
            </LineAction>
          }
        >
          {nameOf(passkey)}
        </Line>
      ))}
    </Rows>
  )
}
