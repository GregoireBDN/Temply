import { notificationControllerTest } from '@temply/api-client'
import type { NotificationSettingsDto } from '@temply/api-client'
import { Line, LineAction, Switch } from '@temply/ui'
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
export function ThisDeviceLine({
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
  if (hint)
    return (
      <Line label="Cet appareil">
        <p className="text-[17px] leading-normal font-normal tracking-normal sm:text-[19px]">
          {hint}
        </p>
      </Line>
    )
  return (
    <Line
      label="Cet appareil"
      action={
        <Switch
          aria-label="Sur cet appareil"
          checked={state === 'on'}
          disabled={busy || !state}
          onCheckedChange={toggle}
        />
      }
    >
      <div className="flex flex-wrap items-center gap-x-6">
        {state === 'on' ? 'Activées' : 'Désactivées'}
        {state === 'on' && (
          <LineAction
            disabled={busy}
            onClick={test}
            className="tracking-normal"
          >
            Envoyer un essai
          </LineAction>
        )}
      </div>
    </Line>
  )
}
