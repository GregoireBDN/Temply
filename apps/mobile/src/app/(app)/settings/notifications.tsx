import {
  notificationControllerChooseKind,
  notificationControllerChooseQuietHours,
  notificationControllerSettings,
  notificationControllerTest,
} from '@temply/api-client'
import type {
  KindSettingDto,
  NotificationSettingsDto,
  QuietHoursDto,
} from '@temply/api-client'
import {
  Button,
  List,
  ListRow,
  Notice,
  Screen,
  SkeletonList,
  Switch,
  TimeRow,
  haptics,
} from '@temply/ui-native'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Linking } from 'react-native'
import { pushAvailable, turnPushOff, turnPushOn } from '@/lib/push'

const BOUNDS = [
  { key: 'startMinute', label: 'De' },
  { key: 'endMinute', label: 'À' },
] as const

function askInSettings() {
  Alert.alert('Notifications refusées', undefined, [
    { text: 'Annuler', style: 'cancel' },
    {
      text: 'Ouvrir les réglages',
      onPress: () => void Linking.openSettings(),
    },
  ])
}

/** Every choice is saved at once. */
export default function NotificationsScreen() {
  const [settings, setSettings] = useState<NotificationSettingsDto>()
  const [error, setError] = useState<string>()

  const show = useCallback(({ data }: { data?: NotificationSettingsDto }) => {
    if (data) setSettings(data)
    else setError('Impossible de lire vos réglages.')
    return Boolean(data)
  }, [])
  const load = async () => {
    setError(undefined)
    return show(await notificationControllerSettings())
  }
  useEffect(() => {
    void notificationControllerSettings().then(show)
  }, [show])

  if (!settings)
    return (
      <Screen>
        {error ? (
          <>
            <Notice tone="error">{error}</Notice>
            <Button onPress={load}>Réessayer</Button>
          </>
        ) : (
          <SkeletonList rows={4} />
        )}
      </Screen>
    )
  const { kinds, quietHours, thisDevice } = settings

  /** Shows the choice right away, and what is really saved if it fails. */
  async function save(
    next: Partial<NotificationSettingsDto>,
    request: () => Promise<boolean>,
  ) {
    setError(undefined)
    setSettings((now) => now && { ...now, ...next })
    if (await request()) return
    haptics.error()
    // Without network, what was there before the choice.
    if (!show(await notificationControllerSettings())) setSettings(settings)
    setError('Le réglage n’a pas été enregistré.')
  }

  const saveKind = (changed: KindSettingDto) => {
    const { kind, push, email } = changed
    return save(
      { kinds: kinds.map((one) => (one.kind === kind ? changed : one)) },
      async () => {
        const { response } = await notificationControllerChooseKind({
          path: { kind },
          body: { push, email },
        })
        return Boolean(response?.ok)
      },
    )
  }

  const saveQuietHours = (next: Partial<QuietHoursDto>) => {
    const changed = {
      ...quietHours,
      ...next,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }
    return save({ quietHours: changed }, async () => {
      const { response } = await notificationControllerChooseQuietHours({
        body: changed,
      })
      return Boolean(response?.ok)
    })
  }

  const saveDevice = (on: boolean) =>
    save({ thisDevice: on }, async () => {
      if (!on) return turnPushOff()
      const result = await turnPushOn()
      if (result !== 'denied') return result === 'on'
      setSettings((now) => now && { ...now, thisDevice: false })
      askInSettings()
      return true
    })

  async function test() {
    const { data } = await notificationControllerTest()
    setError(data?.sent ? undefined : 'L’essai n’est pas parti.')
    if (!data?.sent) show(await notificationControllerSettings())
    return Boolean(data?.sent)
  }

  return (
    <Screen>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {pushAvailable ? (
        <List>
          <ListRow
            label="Sur cet appareil"
            trailing={
              <Switch
                label="Sur cet appareil"
                value={thisDevice}
                onValueChange={(on) => void saveDevice(on)}
              />
            }
          />
        </List>
      ) : null}
      {pushAvailable && thisDevice ? (
        <Button variant="secondary" onPress={test}>
          Envoyer un essai
        </Button>
      ) : null}
      {kinds.map((setting) => (
        <KindList key={setting.kind} setting={setting} onChange={saveKind} />
      ))}
      <List>
        <ListRow
          label="Heures calmes"
          trailing={
            <Switch
              label="Heures calmes"
              value={quietHours.enabled}
              onValueChange={(enabled) => void saveQuietHours({ enabled })}
            />
          }
        />
        {quietHours.enabled
          ? BOUNDS.map(({ key, label }) => (
              <TimeRow
                key={key}
                label={label}
                minute={quietHours[key]}
                onChange={(minute) => void saveQuietHours({ [key]: minute })}
              />
            ))
          : null}
      </List>
    </Screen>
  )
}

/** Where one kind of notification goes. */
function KindList({
  setting,
  onChange,
}: {
  setting: KindSettingDto
  onChange: (setting: KindSettingDto) => Promise<void>
}) {
  const { label, push, email, emailLocked } = setting
  return (
    <List title={label}>
      <ListRow
        label="Appareils"
        trailing={
          <Switch
            label={`${label} : Appareils`}
            value={push}
            onValueChange={(on) => void onChange({ ...setting, push: on })}
          />
        }
      />
      <ListRow
        label="Email"
        value={emailLocked ? 'Toujours' : undefined}
        trailing={
          emailLocked ? null : (
            <Switch
              label={`${label} : Email`}
              value={email}
              onValueChange={(on) => void onChange({ ...setting, email: on })}
            />
          )
        }
      />
    </List>
  )
}
