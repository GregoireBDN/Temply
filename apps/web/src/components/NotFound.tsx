import { Link } from '@tanstack/react-router'
import { Button, ErrorState } from '@temply/ui'
import { ROUTES } from '#/lib/routes'

export default function NotFound() {
  return (
    <ErrorState
      kind="not-found"
      heading="h1"
      action={
        <Button asChild size="lg">
          <Link to={ROUTES.home}>Retour à l'accueil</Link>
        </Button>
      }
    />
  )
}
