import {
  sessionsControllerEnd,
  sessionsControllerEndOthers,
  sessionsControllerList,
} from '@temply/api-client'
import type { SessionDto } from '@temply/api-client'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  SkeletonList,
} from '@temply/ui'
import { MonitorSmartphoneIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'

const lastUsed = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

/** The devices signed in to the account. */
export function DevicesCard() {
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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MonitorSmartphoneIcon className="size-4 text-muted-foreground" />
          Appareils
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {failed ? (
          <ErrorState
            size="sm"
            heading="h3"
            title="Appareils indisponibles"
            action={
              <Button variant="secondary" onClick={load}>
                Réessayer
              </Button>
            }
          />
        ) : null}
        {!devices && !failed ? <SkeletonList rows={2} /> : null}
        <ul className="divide-border divide-y">
          {devices?.map((device) => (
            <li
              key={device.id}
              className="flex min-h-14 items-center justify-between gap-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {device.device ?? 'Appareil inconnu'}
                </p>
                <p className="text-muted-foreground text-sm">
                  {device.current
                    ? 'Cet appareil'
                    : lastUsed(device.lastUsedAt)}
                </p>
              </div>
              {device.current ? null : (
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label={`Déconnecter ${device.device ?? "l'appareil inconnu"}`}
                  onClick={() =>
                    signOut(() =>
                      sessionsControllerEnd({ path: { id: device.id } }),
                    )
                  }
                >
                  Déconnecter
                </Button>
              )}
            </li>
          ))}
        </ul>
        {devices && devices.length > 2 ? (
          <Button
            variant="secondary"
            outline
            onClick={() => signOut(() => sessionsControllerEndOthers())}
          >
            Déconnecter les autres
          </Button>
        ) : null}
      </CardContent>
    </Card>
  )
}
