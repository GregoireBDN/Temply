import { useNavigate } from '@tanstack/react-router'
import { profileControllerRemove } from '@temply/api-client'
import { ConfirmDialog, Line, LineAction } from '@temply/ui'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'

/** How old the account is, and its end. */
export function AccountLine({ createdAt }: { createdAt: string }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const since = new Date(createdAt).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    // The same day for the server and the browser.
    timeZone: 'Europe/Paris',
  })

  async function remove() {
    setDeleting(true)
    const { error } = await profileControllerRemove({ throwOnError: false })
    if (error) {
      toast.error('Impossible de supprimer le compte')
      setDeleting(false)
      return
    }
    await logout()
    await navigate({ to: ROUTES.auth })
  }

  return (
    <Line
      label="Compte"
      action={
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          onConfirm={remove}
          title="Supprimer votre compte ?"
          description="Toutes vos données seront effacées, sans retour possible."
          confirmLabel="Supprimer mon compte"
          variant="danger"
          loading={deleting}
          trigger={
            <LineAction aria-label="Supprimer mon compte">Supprimer</LineAction>
          }
        />
      }
    >
      Depuis le {since}
    </Line>
  )
}
