import {
  notificationControllerChooseKind,
  notificationControllerChooseQuietHours,
  notificationControllerSettings,
} from '@temply/api-client'
import type {
  KindSettingDto,
  NotificationSettingsDto,
  QuietHoursDto,
} from '@temply/api-client'
import { Button, ErrorState, Lines, SkeletonList } from '@temply/ui'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { KindLines } from './KindLines'
import { QuietHoursLine } from './QuietHoursLine'
import { ThisDeviceLine } from './ThisDeviceLine'

/** Every choice is saved at once. */
export function NotificationSettings() {
  const [settings, setSettings] = useState<NotificationSettingsDto>()
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    const { data } = await notificationControllerSettings({
      throwOnError: false,
    })
    if (data) setSettings(data)
    setFailed(!data)
  }, [])
  useEffect(() => void load(), [load])

  if (failed)
    return (
      <ErrorState
        title="Réglages indisponibles"
        action={
          <Button variant="secondary" onClick={load}>
            Réessayer
          </Button>
        }
      />
    )
  if (!settings) return <SkeletonList rows={4} />
  const { kinds, quietHours } = settings

  /** Shows the choice right away, and what is really saved if it fails. */
  async function save(
    next: Partial<NotificationSettingsDto>,
    request: Promise<{ response?: Response }>,
  ) {
    setSettings((now) => now && { ...now, ...next })
    const { response } = await request
    if (response?.ok) return
    toast.error('Le réglage n’a pas été enregistré')
    await load()
  }

  const saveKind = (changed: KindSettingDto) => {
    const { kind, push, email } = changed
    return save(
      { kinds: kinds.map((one) => (one.kind === kind ? changed : one)) },
      notificationControllerChooseKind({
        path: { kind },
        body: { push, email },
        throwOnError: false,
      }),
    )
  }

  const saveQuietHours = (changed: QuietHoursDto) => {
    if (changed.startMinute === changed.endMinute) {
      toast.error('Choisissez deux heures différentes')
      return load()
    }
    return save(
      { quietHours: changed },
      notificationControllerChooseQuietHours({
        body: changed,
        throwOnError: false,
      }),
    )
  }

  return (
    <>
      <Lines>
        <ThisDeviceLine settings={settings} onGone={load} />
        <QuietHoursLine quietHours={quietHours} onChange={saveQuietHours} />
      </Lines>
      <Lines title="Ce que vous recevez">
        <KindLines kinds={kinds} onChange={saveKind} />
      </Lines>
    </>
  )
}
