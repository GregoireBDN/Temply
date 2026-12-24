import { createFileRoute, redirect } from '@tanstack/react-router'
import { NotificationSettings } from '#/components/notifications'
import { Screen } from '#/components/Screen'
import { getMe } from '#/lib/auth'
import { ROUTES } from '#/lib/routes'

export const Route = createFileRoute('/notifications')({
  loader: async () => {
    if (!(await getMe())) throw redirect({ to: ROUTES.auth })
  },
  component: NotificationsPage,
})

function NotificationsPage() {
  return (
    <Screen title="Notifications">
      <NotificationSettings />
    </Screen>
  )
}
