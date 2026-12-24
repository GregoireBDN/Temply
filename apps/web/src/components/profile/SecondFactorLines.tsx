import {
  secondFactorControllerRenewRecoveryCodes,
  secondFactorControllerSetUp,
  secondFactorControllerStatus,
  secondFactorControllerTurnOff,
} from '@temply/api-client'
import type { SecondFactorDto } from '@temply/api-client'
import { ConfirmDialog, Line, LineAction } from '@temply/ui'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { FailedLine, LoadingLine } from './line-states'
import { SecondFactorDialog } from './SecondFactorDialog'
import type { SecondFactorStep } from './SecondFactorDialog'

const LABEL = 'Double vérification'

/** A code of an authenticator app after the password. */
export function SecondFactorLines() {
  const [status, setStatus] = useState<SecondFactorDto>()
  const [failed, setFailed] = useState(false)
  const [step, setStep] = useState<SecondFactorStep>()
  const [pending, setPending] = useState(false)
  const [turningOff, setTurningOff] = useState(false)

  const load = useCallback(async () => {
    const { data } = await secondFactorControllerStatus()
    if (data) setStatus(data)
    setFailed(!data)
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

  if (failed) return <FailedLine label={LABEL} onRetry={load} />
  if (!status) return <LoadingLine label={LABEL} />
  return (
    <>
      <Line
        label={LABEL}
        action={
          status.enabled ? (
            <LineAction onClick={() => setTurningOff(true)}>
              Désactiver
            </LineAction>
          ) : (
            <LineAction loading={pending} onClick={setUp}>
              Activer
            </LineAction>
          )
        }
      >
        {status.enabled ? 'Activée' : 'Désactivée'}
      </Line>
      {status.enabled && (
        <Line
          label="Codes de secours"
          action={
            <LineAction loading={pending} onClick={renewCodes}>
              Renouveler
            </LineAction>
          }
        >
          {status.recoveryCodesLeft}
          {status.recoveryCodesLeft > 1 ? ' restants' : ' restant'}
        </Line>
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
        variant="danger"
      />
    </>
  )
}
