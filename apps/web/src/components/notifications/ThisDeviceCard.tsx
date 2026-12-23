import { notificationControllerTest } from '@temply/api-client'
import type { NotificationSettingsDto } from '@temply/api-client'
import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Switch,
} from '@temply/ui'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { readPushState, turnPushOff, turnPushOn } from '#/lib/pwa/push'
import type { PushState } from '#/lib/pwa/push'

const HINTS: Partial<Record<PushState, string>> = {
  install: 'Ajoutez l’app à l’écran d’accueil pour les recevoir.',
  denied: 'Autorisez les notifications dans les réglages du navigateur.',
  unsupported: 'Ce navigateur ne reçoit pas de notifications.',
}

/** Turns the notifications of this browser on or off. */
export function ThisDeviceCard({
  settings,
  onGone,
}: {
  settings: NotificationSettingsDto
  /** A test that fails may mean the server has dropped this device. */
  onGone: () => Promise<void>
}) {
  const [state, setState] = useState<PushState>()
  const [busy, setBusy] = useState(false)

  useEffect(() => void readPushState(settings).then(setState), [settings])

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true)
    await action().catch(() => toast.error(failure))
    setBusy(false)
  }

  const toggle = (on: boolean) =>
    run(
      async () =>
        setState(await (on ? turnPushOn(settings.pushKey) : turnPushOff())),
      'Le changement n’a pas pu être fait. Réessayez.',
    )

  const test = () =>
    run(async () => {
      const { data } = await notificationControllerTest({ throwOnError: true })
      if (data.sent) return void toast.success('Essai envoyé')
      await onGone()
      throw new Error('Not sent')
    }, 'L’essai n’est pas parti. Réessayez.')

  const hint = state && HINTS[state]
  return (
    <Card>
      <CardHeader>
        <CardTitle id="this-device">Sur cet appareil</CardTitle>
        {hint ? (
          <CardDescription>{hint}</CardDescription>
        ) : (
          <CardAction className="self-center">
            <Switch
              aria-labelledby="this-device"
              checked={state === 'on'}
              disabled={busy || !state}
              onCheckedChange={toggle}
            />
          </CardAction>
        )}
      </CardHeader>
      {state === 'on' ? (
        <CardContent>
          <Button variant="secondary" disabled={busy} onClick={test}>
            Envoyer un essai
          </Button>
        </CardContent>
      ) : null}
    </Card>
  )
}
