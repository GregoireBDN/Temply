import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { PasskeyButton } from '#/components/auth'
import { Card, CardContent, CardHeader, CardTitle } from '@temply/ui'

/**
 * Opened by the mobile app in the phone's browser: a passkey belongs to this
 * site, so this page asks for it, then leads back to the app.
 */
export const Route = createFileRoute('/app-passkey')({
  validateSearch: z.object({ app: z.string().catch('') }),
  component: AppPasskeyPage,
})

function AppPasskeyPage() {
  const { app } = Route.useSearch()
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Connexion</CardTitle>
        </CardHeader>
        <CardContent>
          <PasskeyButton forApp={app} />
        </CardContent>
      </Card>
    </div>
  )
}
