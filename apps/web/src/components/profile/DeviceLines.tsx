import {
  sessionsControllerEnd,
  sessionsControllerEndOthers,
  sessionsControllerList,
} from '@temply/api-client'
import type { SessionDto } from '@temply/api-client'
import { Line, LineAction } from '@temply/ui'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { FailedLine, LoadingLine } from './line-states'

const lastUsed = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

/** The devices signed in to the account. */
export function DeviceLines() {
  const [devices, setDevices] = useState<SessionDto[]>()
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    const { data } = await sessionsControllerList({ throwOnError: false })
    if (data) setDevices(data)
    setFailed(!data)
  }, [])

  useEffect(() => void load(), [load])

  async function signOut(end: () => Promise<{ response?: Response }>) {
    const { response } = await end()
    if (!response?.ok) toast.error("L'appareil n'a pas pu être déconnecté")
    await load()
  }

  if (failed) return <FailedLine label="Appareils" onRetry={load} />
  if (!devices) return <LoadingLine label="Appareils" />
  return (
    <>
      {devices.map((device) => (
        <Line
          key={device.id}
          label={device.current ? 'Cet appareil' : lastUsed(device.lastUsedAt)}
          action={
            !device.current && (
              <LineAction
                aria-label={`Déconnecter ${device.device ?? "l'appareil inconnu"}`}
                onClick={() =>
                  signOut(() =>
                    sessionsControllerEnd({ path: { id: device.id } }),
                  )
                }
              >
                Déconnecter
              </LineAction>
            )
          }
        >
          {device.device ?? 'Appareil inconnu'}
        </Line>
      ))}
      {devices.length > 2 && (
        <Line
          label="Appareils"
          action={
            <LineAction
              onClick={() => signOut(() => sessionsControllerEndOthers())}
            >
              Déconnecter les autres
            </LineAction>
          }
        >
          {devices.length} connectés
        </Line>
      )}
    </>
  )
}
