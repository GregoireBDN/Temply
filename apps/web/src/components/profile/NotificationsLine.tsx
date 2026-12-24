import { Link } from '@tanstack/react-router'
import { notificationControllerSettings } from '@temply/api-client'
import type { KindSettingDto } from '@temply/api-client'
import { Line, LineAction } from '@temply/ui'
import { useCallback, useEffect, useState } from 'react'
import { ROUTES } from '#/lib/routes'
import { FailedLine, LoadingLine } from './line-states'

function channelsOf(kinds: KindSettingDto[]): string {
  const push = kinds.some((kind) => kind.push)
  const email = kinds.some((kind) => kind.email)
  if (push && email) return 'Appareils et email'
  if (push) return 'Appareils'
  return email ? 'Email' : 'Aucune'
}

/** Where the notifications go; the choices have their own screen. */
export function NotificationsLine() {
  const [kinds, setKinds] = useState<KindSettingDto[]>()
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    const { data } = await notificationControllerSettings({
      throwOnError: false,
    })
    if (data) setKinds(data.kinds)
    setFailed(!data)
  }, [])
  useEffect(() => void load(), [load])

  if (failed) return <FailedLine label="Notifications" onRetry={load} />
  if (!kinds) return <LoadingLine label="Notifications" />
  return (
    <Line
      label="Notifications"
      action={
        <LineAction asChild>
          <Link to={ROUTES.notifications} aria-label="Régler les notifications">
            Régler
          </Link>
        </LineAction>
      }
    >
      {channelsOf(kinds)}
    </Line>
  )
}
