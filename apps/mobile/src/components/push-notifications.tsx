import {
  clearLastNotificationResponse,
  useLastNotificationResponse,
} from 'expo-notifications'
import { useRouter } from 'expo-router'
import type { Href } from 'expo-router'
import { useEffect } from 'react'
import { restorePush } from '@/lib/push'

/** The screen of each page a notification opens; the others open the app. */
const SCREENS: Record<string, Href> = {
  '/profile': '/settings',
  '/notifications': '/settings/notifications',
}

/** Shows nothing: opens the right screen when a notification is tapped. */
export function PushNotifications() {
  const router = useRouter()
  const response = useLastNotificationResponse()

  useEffect(() => void restorePush(), [])

  useEffect(() => {
    if (!response) return
    const url = response.notification.request.content.data?.url
    clearLastNotificationResponse()
    const screen = typeof url === 'string' ? SCREENS[url] : undefined
    if (screen) router.push(screen)
  }, [response, router])

  return null
}
