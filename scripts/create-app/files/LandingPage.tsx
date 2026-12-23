import { Link } from '@tanstack/react-router'
import { Button } from '@temply/ui'
import { ROUTES } from '#/lib/routes'

/** What a visitor sees before signing in: replace it with your own. */
export default function LandingPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center gap-6 px-4 py-24 text-center">
      <h1 className="text-5xl font-bold tracking-tight">Temply</h1>
      <p className="text-muted-foreground text-lg">
        Votre app commence ici. Dites en une phrase ce qu’elle apporte.
      </p>
      <Button asChild size="xl">
        <Link to={ROUTES.auth}>Commencer</Link>
      </Button>
    </main>
  )
}
