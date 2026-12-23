import {
  notificationControllerRemoveDevice,
  notificationControllerSavePhone,
} from '@temply/api-client'
import { isRunningInExpoGo } from 'expo'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

/** Made by `eas init`; without it, the app offers no push (docs/mobile.md). */
const projectId: string | undefined =
  Constants.expoConfig?.extra?.['eas']?.projectId

/** Expo Go has no push on Android. */
export const pushAvailable =
  Boolean(projectId) && !(Platform.OS === 'android' && isRunningInExpoGo())

/** Whether this phone asked for them: a new session takes them back. */
const KEY = 'settings.push'
const ON = 'on'

/** Shown even while the app is open. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
})

async function register(): Promise<boolean> {
  const { data: token } = await Notifications.getExpoPushTokenAsync({
    projectId,
  })
  const { response } = await notificationControllerSavePhone({
    body: { token },
  })
  return Boolean(response?.ok)
}

/** The system asks only once: after a refusal, only its settings can undo it. */
export async function turnPushOn(): Promise<'on' | 'denied' | 'failed'> {
  try {
    // Android asks nothing before a channel exists.
    if (Platform.OS === 'android')
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Notifications',
        importance: Notifications.AndroidImportance.DEFAULT,
      })
    const { granted } = await Notifications.requestPermissionsAsync()
    if (!granted) return 'denied'
    if (!(await register())) return 'failed'
    SecureStore.setItem(KEY, ON)
    return 'on'
  } catch {
    return 'failed'
  }
}

export async function turnPushOff(): Promise<boolean> {
  const { response } = await notificationControllerRemoveDevice()
  if (!response?.ok) return false
  SecureStore.setItem(KEY, 'off')
  return true
}

/**
 * Once signed in: registers this phone again for the new session, if it had
 * them on. Never asks the permission. Tried again at the next start.
 */
export async function restorePush(): Promise<void> {
  if (!pushAvailable || SecureStore.getItem(KEY) !== ON) return
  try {
    const { granted } = await Notifications.getPermissionsAsync()
    if (granted) await register()
  } catch {
    // No network, most often.
  }
}

/** The server stops with the session; this holds even when it is unreachable. */
export async function silencePhone(): Promise<void> {
  if (!pushAvailable || SecureStore.getItem(KEY) !== ON) return
  await Notifications.unregisterForNotificationsAsync().catch(() => undefined)
}
