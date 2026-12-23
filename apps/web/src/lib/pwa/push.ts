import {
  notificationControllerRemoveDevice,
  notificationControllerSaveBrowser,
} from '@temply/api-client'
import type { NotificationSettingsDto } from '@temply/api-client'

/**
 * The notifications of this browser. They go through the service worker, so
 * only an app built for production has them, not `pnpm dev`.
 */
export type PushState =
  | 'unsupported'
  /** An iPhone or iPad allows them once the app is on the home screen. */
  | 'install'
  /** Refused in the settings of the browser: only the user can undo it. */
  | 'denied'
  | 'off'
  | 'on'

const isIos = () =>
  /iPhone|iPad/.test(navigator.userAgent) ||
  // An iPad says it is a Mac, but a Mac has no touch screen.
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

async function pushManager(): Promise<PushManager | undefined> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
  return (await navigator.serviceWorker.getRegistration())?.pushManager
}

const base64Url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')

export async function readPushState({
  thisDevice,
  pushKey,
}: NotificationSettingsDto): Promise<PushState> {
  const manager = await pushManager()
  if (!manager)
    return isIos() && !('PushManager' in window) ? 'install' : 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  // Made for another key, the server can no longer use it.
  const key = (await manager.getSubscription())?.options.applicationServerKey
  return thisDevice && key && base64Url(key) === pushKey ? 'on' : 'off'
}

/** Call it from a tap: browsers ask the permission at no other time. */
export async function turnPushOn(pushKey: string): Promise<PushState> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted')
    return permission === 'denied' ? 'denied' : 'off'
  const manager = await pushManager()
  if (!manager) return 'unsupported'
  // Always a new one: an old one may belong to another account.
  await (await manager.getSubscription())?.unsubscribe()
  const { endpoint, keys } = (
    await manager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: pushKey,
    })
  ).toJSON()
  await notificationControllerSaveBrowser({
    body: {
      endpoint: endpoint ?? '',
      p256dh: keys?.['p256dh'] ?? '',
      auth: keys?.['auth'] ?? '',
    },
    throwOnError: true,
  })
  return 'on'
}

export async function turnPushOff(): Promise<PushState> {
  await notificationControllerRemoveDevice({ throwOnError: true })
  await (await (await pushManager())?.getSubscription())?.unsubscribe()
  return 'off'
}
