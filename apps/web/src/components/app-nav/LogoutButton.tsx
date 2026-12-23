import { useNavigate } from '@tanstack/react-router'
import { Button, ConfirmDialog } from '@temply/ui'
import type { ButtonProps } from '@temply/ui'
import { useState } from 'react'
import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'

/** Signs out, after a confirmation. */
export function LogoutButton(props: Omit<ButtonProps, 'onClick'>) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  async function onConfirm() {
    setPending(true)
    try {
      await logout()
      await navigate({ to: ROUTES.auth })
    } finally {
      setPending(false)
      setOpen(false)
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      onConfirm={onConfirm}
      title="Se déconnecter ?"
      description=""
      confirmLabel="Se déconnecter"
      variant="danger"
      loading={pending}
      trigger={<Button {...props} />}
    />
  )
}
