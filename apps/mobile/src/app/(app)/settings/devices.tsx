import {
  sessionsControllerEnd,
  sessionsControllerEndOthers,
  sessionsControllerList,
} from '@temply/api-client'
import type { SessionDto } from '@temply/api-client'
import {
  Button,
  List,
  ListRow,
  Notice,
  Screen,
  SkeletonList,
  haptics,
} from '@temply/ui-native'
import { useCallback, useEffect, useState } from 'react'
import { Alert } from 'react-native'

const nameOf = ({ device }: SessionDto) => device ?? 'Appareil inconnu'

const lastUsed = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

/** The devices signed in to the account: a tap signs another one out. */
export default function DevicesScreen() {
  const [devices, setDevices] = useState<SessionDto[]>()
  const [error, setError] = useState<string>()

  const show = useCallback(({ data }: { data?: SessionDto[] }) => {
    if (data) setDevices(data)
    setError(data ? undefined : 'Impossible de lire vos appareils.')
    return Boolean(data)
  }, [])
  const load = () => sessionsControllerList().then(show)

  useEffect(() => {
    void sessionsControllerList().then(show)
  }, [show])

  async function signOut(device: SessionDto) {
    const { response } = await sessionsControllerEnd({
      path: { id: device.id },
    })
    if (response?.ok) haptics.success()
    else haptics.error()
    await load()
  }

  async function signOutOthers() {
    const { response } = await sessionsControllerEndOthers()
    await load()
    return Boolean(response?.ok)
  }

  function confirm(device: SessionDto) {
    Alert.alert(`Déconnecter ${nameOf(device)} ?`, undefined, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Déconnecter',
        style: 'destructive',
        onPress: () => void signOut(device),
      },
    ])
  }

  return (
    <Screen>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {!devices && error ? <Button onPress={load}>Réessayer</Button> : null}
      {!devices && !error ? <SkeletonList rows={2} /> : null}
      {devices ? (
        <List>
          {devices.map((device) => (
            <ListRow
              key={device.id}
              label={nameOf(device)}
              value={
                device.current ? 'Cet appareil' : lastUsed(device.lastUsedAt)
              }
              onPress={device.current ? undefined : () => confirm(device)}
            />
          ))}
        </List>
      ) : null}
      {devices && devices.length > 1 ? (
        <Button variant="secondary" onPress={signOutOthers}>
          Déconnecter les autres
        </Button>
      ) : null}
    </Screen>
  )
}
