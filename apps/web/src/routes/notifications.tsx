import { createFileRoute, redirect } from '@tanstack/react-router'
import { NotificationSettings } from '#/components/notifications'
import { ScreenTitle } from '#/components/ScreenTitle'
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
    <main className="flex-1">
      <ScreenTitle>Notifications</ScreenTitle>
      <div className="page-wrap px-4 py-2 sm:px-10 sm:py-4">
        <NotificationSettings />
      </div>
    </main>
  )
}
