import { createFileRoute, Link } from '@tanstack/react-router'
import { MailCheckIcon } from 'lucide-react'
import type { UserDto } from '@temply/api-client'
import { ROUTES } from '#/lib/routes'
import { Button, Card, CardHeader, CardTitle } from '@temply/ui'
import LandingPage from '#/components/LandingPage'
import { getMe } from '#/lib/auth'

export const Route = createFileRoute('/')({
  // The landing page stays up when the API is down.
  loader: async () => ({ user: await getMe().catch(() => null) }),
  component: HomePage,
})

function HomePage() {
  const { user } = Route.useLoaderData()
  return user ? <LoggedInHome user={user} /> : <LandingPage />
}

function getGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 6) return 'Bonne nuit'
  if (hour < 18) return 'Bonjour'
  return 'Bonsoir'
}

function LoggedInHome({ user }: { user: UserDto }) {
  const firstName = user.name.split(' ')[0] ?? user.name
  const greeting = getGreeting()
  const memberSince = new Date(user.createdAt).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
  const needsVerification = !user.emailVerifiedAt

  return (
    <main className="page-wrap relative flex flex-1 flex-col justify-center px-4 py-8 sm:py-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 overflow-hidden">
        <div className="bg-primary/20 absolute -top-24 left-1/4 size-72 rounded-full blur-3xl animate-pulse" />
        <div
          className="bg-info/20 absolute -top-10 right-1/4 size-72 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: '1.5s' }}
        />
      </div>

      <div className="mx-auto max-w-3xl space-y-10">
        <header className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            {greeting},{' '}
            <span className="from-primary to-info bg-gradient-to-r bg-clip-text text-transparent">
              {firstName}
            </span>{' '}
            <span className="inline-block origin-[70%_70%] animate-[wave_1.4s_ease-in-out_2]">
              👋
            </span>
          </h1>
          <p className="text-muted-foreground text-lg">
            Membre depuis {memberSince}.
          </p>
        </header>

        {needsVerification && <VerifyEmailCard />}
      </div>

      <style>{`
        @keyframes wave {
          0%, 60%, 100% { transform: rotate(0deg); }
          10%, 30% { transform: rotate(14deg); }
          20% { transform: rotate(-8deg); }
          40% { transform: rotate(-4deg); }
          50% { transform: rotate(10deg); }
        }
      `}</style>
    </main>
  )
}

function VerifyEmailCard() {
  return (
    <Card className="animate-in fade-in slide-in-from-bottom-6 duration-700 delay-150">
      <CardHeader className="flex flex-row flex-wrap items-center gap-3">
        <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
          <MailCheckIcon className="size-5" />
        </div>
        <CardTitle className="basis-36 grow text-base break-normal">
          Confirmez votre email
        </CardTitle>
        <Button asChild size="sm">
          <Link to={ROUTES.verifyEmail}>Entrer le code</Link>
        </Button>
      </CardHeader>
    </Card>
  )
}
