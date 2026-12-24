import {
  passkeysControllerList,
  passkeysControllerRemove,
} from '@temply/api-client'
import type { PasskeyDto } from '@temply/api-client'
import { ConfirmDialog, Line, LineAction } from '@temply/ui'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { createPasskey, passkeysSupported } from '#/lib/passkeys'
import { FailedLine, LoadingLine } from './line-states'

const HTTP_CONFLICT = 409

const nameOf = (passkey: PasskeyDto) => passkey.device ?? 'Passkey'
const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

/** The passkeys of the account; hidden where the browser has none to offer. */
export function PasskeyLines() {
  const [passkeys, setPasskeys] = useState<PasskeyDto[]>()
  const [failed, setFailed] = useState(false)
  const [supported, setSupported] = useState(false)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<PasskeyDto>()

  const load = useCallback(async () => {
    const { data } = await passkeysControllerList()
    if (data) setPasskeys(data)
    setFailed(!data)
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

  if (failed) return <FailedLine label="Passkeys" onRetry={load} />
  if (!passkeys) return <LoadingLine label="Passkeys" />
  if (!supported && passkeys.length === 0) return null
  return (
    <>
      <Line
        label="Passkeys"
        action={
          supported && (
            <LineAction loading={adding} onClick={add}>
              Ajouter
            </LineAction>
          )
        }
      >
        {passkeys.length === 0 ? 'Aucune' : passkeys.length}
      </Line>
      {passkeys.map((passkey) => (
        <Line
          key={passkey.id}
          label={`Passkey du ${dayOf(passkey.createdAt)}`}
          action={
            <LineAction
              aria-label={`Supprimer ${nameOf(passkey)}`}
              onClick={() => setRemoving(passkey)}
            >
              Supprimer
            </LineAction>
          }
        >
          {nameOf(passkey)}
        </Line>
      ))}
      <ConfirmDialog
        open={removing !== undefined}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        onConfirm={() => removing && remove(removing)}
        title="Supprimer cette passkey ?"
        description="Elle ne permettra plus de se connecter."
        confirmLabel="Supprimer"
        variant="danger"
      />
    </>
  )
}
