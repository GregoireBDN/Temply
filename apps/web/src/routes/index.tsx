import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  MailCheckIcon,
  RefreshCwIcon,
} from 'lucide-react'
import { authControllerResendVerification } from '@temply/api-client'
import type { UserDto } from '@temply/api-client'
import { isRateLimited, rateLimitMessage } from '#/lib/api-errors'
import {
  Button,
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@temply/ui'
import LandingPage from '#/components/LandingPage'
import { getMe } from '#/lib/auth'

export const Route = createFileRoute('/')({
  loader: async () => ({ user: await getMe() }),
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
    <main className="page-wrap relative flex flex-1 flex-col justify-center px-4 py-16 sm:py-24">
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
            {needsVerification
              ? 'Bienvenue sur Temply ! Une dernière étape avant de profiter pleinement de votre compte.'
              : `Heureux de vous revoir. Membre depuis ${memberSince}.`}
          </p>
        </header>

        {needsVerification && <VerifyEmailCard email={user.email} />}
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

function VerifyEmailCard({ email }: { email: string }) {
  const [resending, setResending] = useState(false)
  const [sent, setSent] = useState(false)

  async function onResend() {
    setResending(true)
    const res = await authControllerResendVerification({ throwOnError: false })
    setResending(false)
    if (res.error) {
      toast.error(
        isRateLimited(res.response)
          ? rateLimitMessage(res.response)
          : "Impossible d'envoyer l'email",
      )
      return
    }
    setSent(true)
    toast.success('Email renvoyé avec succès')
  }

  return (
    <Card className="animate-in fade-in slide-in-from-bottom-6 duration-700 delay-150">
      <CardHeader className="flex flex-row items-start gap-3">
        <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
          <MailCheckIcon className="size-5" />
        </div>
        <div className="space-y-1.5">
          <CardTitle className="text-base">
            Vérifiez votre adresse email
          </CardTitle>
          <CardDescription className="leading-relaxed">
            Un lien de confirmation a été envoyé à{' '}
            <span className="text-foreground font-medium">{email}</span>.
            Cliquez dessus pour activer l&apos;ensemble des fonctionnalités de
            votre compte.
          </CardDescription>
        </div>
      </CardHeader>

      <CardFooter className="flex-wrap gap-2">
        {sent ? (
          <div className="text-success flex items-center gap-2 text-sm font-medium animate-in fade-in zoom-in-95 duration-300">
            <CheckCircle2Icon className="size-4" />
            Email renvoyé. Pensez à vérifier vos spams.
          </div>
        ) : (
          <>
            <Button onClick={onResend} loading={resending} size="sm">
              <RefreshCwIcon className="size-4" />
              Renvoyer le lien
            </Button>
            <Button asChild variant="secondary" ghost size="sm">
              <Link to="/verify-email">
                J&apos;ai reçu l&apos;email
                <ArrowRightIcon className="size-4" />
              </Link>
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  )
}
