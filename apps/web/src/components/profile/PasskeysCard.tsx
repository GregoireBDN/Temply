import {
  passkeysControllerList,
  passkeysControllerRemove,
} from '@temply/api-client'
import type { PasskeyDto } from '@temply/api-client'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
} from '@temply/ui'
import { FingerprintIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createPasskey, passkeysSupported } from '#/lib/passkeys'

const HTTP_CONFLICT = 409

const nameOf = (passkey: PasskeyDto) => passkey.device ?? 'Passkey'
const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

/** The passkeys of the account; hidden where the browser has none to offer. */
export function PasskeysCard() {
  const [passkeys, setPasskeys] = useState<PasskeyDto[]>([])
  const [supported, setSupported] = useState(false)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<PasskeyDto>()

  const load = useCallback(async () => {
    const { data } = await passkeysControllerList()
    if (data) setPasskeys(data)
  }, [])

  useEffect(() => {
    setSupported(passkeysSupported())
    void load()
  }, [load])

  async function add() {
    setAdding(true)
    const result = await createPasskey()
    setAdding(false)
    if (result === 'failed') toast.error('La passkey n’a pas été ajoutée')
    if (result === 'done') await load()
  }

  async function remove({ id }: PasskeyDto) {
    const { response } = await passkeysControllerRemove({ path: { id } })
    setRemoving(undefined)
    if (response?.status === HTTP_CONFLICT)
      toast.error('C’est votre seul moyen de connexion')
    else if (!response?.ok) toast.error('La passkey n’a pas été supprimée')
    await load()
  }

  if (!supported && passkeys.length === 0) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FingerprintIcon className="size-4 text-muted-foreground" />
          Passkeys
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {passkeys.length > 0 && (
          <ul className="divide-border divide-y">
            {passkeys.map((passkey) => (
              <li
                key={passkey.id}
                className="flex min-h-14 items-center justify-between gap-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{nameOf(passkey)}</p>
                  <p className="text-muted-foreground text-sm">
                    {dayOf(passkey.createdAt)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label={`Supprimer ${nameOf(passkey)}`}
                  onClick={() => setRemoving(passkey)}
                >
                  Supprimer
                </Button>
              </li>
            ))}
          </ul>
        )}
        {supported && (
          <Button variant="secondary" outline loading={adding} onClick={add}>
            Ajouter cet appareil
          </Button>
        )}
        <ConfirmDialog
          open={removing !== undefined}
          onOpenChange={(open) => !open && setRemoving(undefined)}
          onConfirm={() => removing && remove(removing)}
          title="Supprimer cette passkey ?"
          description="Elle ne permettra plus de se connecter."
          confirmLabel="Supprimer"
          cancelLabel="Annuler"
          variant="danger"
        />
      </CardContent>
    </Card>
  )
}
