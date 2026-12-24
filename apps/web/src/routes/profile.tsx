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
import { Screen } from '#/components/Screen'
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
    <Screen
      title="Réglages"
      action={
        // The header has it on a computer.
        <LogoutButton
          variant="primary"
          link
          className="h-auto min-h-[44px] border-0 p-0 text-[16px] md:hidden"
        >
          Se déconnecter
        </LogoutButton>
      }
    >
      <Lines title="Profil">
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
      </Lines>
      <Lines title="Préférences">
        <ThemeLine onSaved={auth.refresh} />
        <NotificationsLine />
      </Lines>
      <Lines title="Sécurité">
        <PasskeyLines />
        <SecondFactorLines />
      </Lines>
      <Lines title="Appareils">
        <DeviceLines />
      </Lines>
      <Lines title="Compte">
        <AccountLine createdAt={user.createdAt} />
      </Lines>
    </Screen>
  )
}
