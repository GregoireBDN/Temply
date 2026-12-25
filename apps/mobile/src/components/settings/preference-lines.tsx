import {
  notificationControllerSettings,
  profileControllerUpdate,
} from '@temply/api-client'
import type { KindSettingDto } from '@temply/api-client'
import { Line, LineAction, Segmented, Switch } from '@temply/ui-native'
import type { ThemeMode } from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { succeeded } from '@/lib/refusals'
import { useSession } from '@/lib/session'
import { useSetting } from '@/lib/use-setting'
import { useVibrations } from '@/lib/vibrations'
import { UnreadLine } from './line-states'

const THEMES = [
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
  { value: 'auto', label: 'Auto' },
] as const

/** Light or dark, on every device of the account. */
export function ThemeLine({ theme }: { theme: ThemeMode }) {
  const { reload } = useSession()

  async function choose(next: ThemeMode) {
    const answer = await profileControllerUpdate({ body: { theme: next } })
    if (succeeded(answer, 'Le thème n’a pas été enregistré')) await reload()
  }

  return (
    <Line label="Apparence">
      <Segmented
        label="Apparence"
        options={THEMES}
        value={theme}
        onChange={(next) => void choose(next)}
      />
    </Line>
  )
}

const readNotifications = () => notificationControllerSettings()

function channelsOf(kinds: KindSettingDto[]): string {
  const push = kinds.some((kind) => kind.push)
  const email = kinds.some((kind) => kind.email)
  if (push && email) return 'Appareils et email'
  if (push) return 'Appareils'
  return email ? 'Email' : 'Aucune'
}

/** Where the notifications go; the choices have their own screen. */
export function NotificationsLine() {
  const router = useRouter()
  const { data, failed, load } = useSetting(readNotifications)
  if (!data)
    return <UnreadLine label="Notifications" failed={failed} onRetry={load} />
  return (
    <Line
      label="Notifications"
      action={
        <LineAction
          label="Régler les notifications"
          onPress={() => router.push('/settings/notifications')}
        >
          Régler
        </LineAction>
      }
    >
      {channelsOf(data.kinds)}
    </Line>
  )
}

/** Of this phone only. */
export function VibrationsLine() {
  const [on, setOn] = useVibrations()
  return (
    <Line
      label="Vibrations"
      action={<Switch label="Vibrations" value={on} onValueChange={setOn} />}
    >
      {on ? 'Activées' : 'Désactivées'}
    </Line>
  )
}
