import { createFileRoute, Link } from '@tanstack/react-router'
import type { UserDto } from '@temply/api-client'
import { Line, LineAction, Lines } from '@temply/ui'
import LandingPage from '#/components/LandingPage'
import { RecentNotes } from '#/components/notes'
import { ScreenTitle } from '#/components/ScreenTitle'
import { getMe } from '#/lib/auth'
import { useGreeting } from '#/lib/greeting'
import { ROUTES } from '#/lib/routes'

export const Route = createFileRoute('/')({
  // The landing page stays up when the API is down.
  loader: async () => ({ user: await getMe().catch(() => null) }),
  component: HomePage,
})

function HomePage() {
  const { user } = Route.useLoaderData()
  return user ? <LoggedInHome user={user} /> : <LandingPage />
}

function LoggedInHome({ user }: { user: UserDto }) {
  const greeting = useGreeting()
  return (
    <main className="flex-1">
      <ScreenTitle>
        {greeting} {user.name.split(' ')[0]}
      </ScreenTitle>
      <Lines className="page-wrap px-4 py-2 sm:px-10 sm:py-4">
        {!user.emailVerifiedAt && (
          <Line
            label="Votre email"
            action={
              <LineAction asChild>
                <Link to={ROUTES.verifyEmail}>Entrer le code</Link>
              </LineAction>
            }
          >
            À confirmer
          </Line>
        )}
        <RecentNotes />
      </Lines>
    </main>
  )
}
