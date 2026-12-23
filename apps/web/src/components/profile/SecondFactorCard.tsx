import {
  secondFactorControllerRenewRecoveryCodes,
  secondFactorControllerSetUp,
  secondFactorControllerStatus,
  secondFactorControllerTurnOff,
} from '@temply/api-client'
import type { SecondFactorDto } from '@temply/api-client'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
} from '@temply/ui'
import { ShieldCheckIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { SecondFactorDialog } from './SecondFactorDialog'
import type { SecondFactorStep } from './SecondFactorDialog'

/** A code of an authenticator app after the password. */
export function SecondFactorCard() {
  const [status, setStatus] = useState<SecondFactorDto>()
  const [step, setStep] = useState<SecondFactorStep>()
  const [pending, setPending] = useState(false)
  const [turningOff, setTurningOff] = useState(false)

  const load = useCallback(async () => {
    const { data } = await secondFactorControllerStatus()
    if (data) setStatus(data)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function show(next: () => Promise<SecondFactorStep | undefined>) {
    setPending(true)
    const answer = await next()
    setPending(false)
    if (answer) setStep(answer)
    else toast.error('Une erreur est survenue. Réessayez.')
  }

  const setUp = () =>
    show(async () => {
      const { data } = await secondFactorControllerSetUp()
      return data && { setup: data }
    })

  const renewCodes = () =>
    show(async () => {
      const { data } = await secondFactorControllerRenewRecoveryCodes()
      return data && { codes: data.codes }
    })

  async function turnOff() {
    const { response } = await secondFactorControllerTurnOff()
    setTurningOff(false)
    if (!response?.ok) toast.error('La double vérification est toujours active')
    await load()
  }

  if (!status) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheckIcon className="size-4 text-muted-foreground" />
          Double vérification
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {status.enabled ? (
          <>
            <div className="flex min-h-14 items-center justify-between gap-3">
              <div>
                <p className="font-medium">Codes de secours</p>
                <p className="text-muted-foreground text-sm">
                  {status.recoveryCodesLeft}
                  {status.recoveryCodesLeft > 1 ? ' restants' : ' restant'}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                loading={pending}
                onClick={renewCodes}
              >
                Renouveler
              </Button>
            </div>
            <Button
              variant="danger"
              outline
              onClick={() => setTurningOff(true)}
            >
              Désactiver
            </Button>
          </>
        ) : (
          <Button variant="secondary" outline loading={pending} onClick={setUp}>
            Activer
          </Button>
        )}
        <SecondFactorDialog
          step={step}
          onStep={(next) => {
            setStep(next)
            void load()
          }}
        />
        <ConfirmDialog
          open={turningOff}
          onOpenChange={setTurningOff}
          onConfirm={turnOff}
          title="Désactiver la double vérification ?"
          description="Le mot de passe suffira pour se connecter."
          confirmLabel="Désactiver"
          cancelLabel="Annuler"
          variant="danger"
        />
      </CardContent>
    </Card>
  )
}
