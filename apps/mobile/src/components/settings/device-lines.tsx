import {
  sessionsControllerEnd,
  sessionsControllerEndOthers,
  sessionsControllerList,
} from '@temply/api-client'
import { Line, LineAction, Rows } from '@temply/ui-native'
import { succeeded } from '@/lib/refusals'
import { useSetting } from '@/lib/use-setting'
import { UnreadLine } from './line-states'

const read = () => sessionsControllerList()

const lastUsed = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

/** The devices signed in to the account. */
export function DeviceLines() {
  const { data: devices, failed, load } = useSetting(read)
  if (!devices)
    return <UnreadLine label="Appareils" failed={failed} onRetry={load} />

  async function signOut(end: () => Promise<{ response?: Response }>) {
    const done = succeeded(await end(), 'L’appareil n’a pas été déconnecté')
    await load()
    return done
  }

  return (
    <Rows>
      {devices.map(({ id, current, device, lastUsedAt }) => (
        <Line
          key={id}
          label={current ? 'Cet appareil' : lastUsed(lastUsedAt)}
          action={
            current ? null : (
              <LineAction
                label={`Déconnecter ${device ?? 'l’appareil inconnu'}`}
                onPress={() =>
                  signOut(() => sessionsControllerEnd({ path: { id } }))
                }
              >
                Déconnecter
              </LineAction>
            )
          }
        >
          {device ?? 'Appareil inconnu'}
        </Line>
      ))}
      {devices.length > 2 ? (
        <Line
          label="En tout"
          action={
            <LineAction
              onPress={() => signOut(() => sessionsControllerEndOthers())}
            >
              Déconnecter les autres
            </LineAction>
          }
        >
          {`${devices.length} connectés`}
        </Line>
      ) : null}
    </Rows>
  )
}
