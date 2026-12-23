import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { Button } from '@temply/ui'
import { ArrowLeftIcon } from 'lucide-react'
import { NotificationSettings } from '#/components/notifications'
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
    <main className="page-wrap px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-2xl space-y-6">
        <Button
          asChild
          variant="secondary"
          ghost
          size="sm"
          className="text-muted-foreground -ml-2"
        >
          <Link to={ROUTES.profile}>
            <ArrowLeftIcon className="size-4" />
            Réglages
          </Link>
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <NotificationSettings />
      </div>
    </main>
  )
}
