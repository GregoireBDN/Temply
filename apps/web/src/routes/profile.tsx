import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { Line, LineAction, Lines } from '@temply/ui'
import { LogoutButton } from '#/components/app-nav'
import {
  AccountLine,
  DeviceLines,
  NameLine,
  NotificationsLine,
  PasskeyLines,
  SecondFactorLines,
  ThemeLine,
} from '#/components/profile'
import { ScreenTitle } from '#/components/ScreenTitle'
import { getMe } from '#/lib/auth'
import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'

export const Route = createFileRoute('/profile')({
  loader: async () => {
    const user = await getMe()
    if (!user) throw redirect({ to: ROUTES.auth })
    return user
  },
  component: ProfilePage,
})

function ProfilePage() {
  const loaded = Route.useLoaderData()
  const auth = useAuth()
  const user = auth.user ?? loaded
  const verified = !!user.emailVerifiedAt

  return (
    <main className="flex-1">
      <ScreenTitle
        action={
          // The header has it on a computer.
          <LogoutButton
            variant="secondary"
            link
            className="h-auto min-h-[44px] rounded-sm border-0 p-0 text-[16px] text-current underline decoration-2 underline-offset-6 hover:text-current md:hidden"
          >
            Se déconnecter
          </LogoutButton>
        }
      >
        Réglages
      </ScreenTitle>
      <Lines className="page-wrap px-4 py-2 sm:px-10 sm:py-4">
        <NameLine name={user.name} onSaved={auth.refresh} />
        <Line
          label={verified ? 'Email vérifié' : 'Email à confirmer'}
          action={
            !verified && (
              <LineAction asChild>
                <Link to={ROUTES.verifyEmail}>Entrer le code</Link>
              </LineAction>
            )
          }
        >
          {user.email}
        </Line>
        <ThemeLine onSaved={auth.refresh} />
        <NotificationsLine />
        <PasskeyLines />
        <SecondFactorLines />
        <DeviceLines />
        <AccountLine createdAt={user.createdAt} />
      </Lines>
    </main>
  )
}
