import { useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { secondFactorControllerTurnOn } from '@temply/api-client'
import type { TotpSetupDto } from '@temply/api-client'
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@temply/ui'
import { CODE_LENGTH, CodeInput } from '#/components/auth'
import { codeErrorMessage } from '#/lib/api-errors'
import { QrCode } from './QrCode'

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success('Copié')
  } catch {
    toast.error('Copie impossible')
  }
}

/** The app being set up, then the recovery codes, shown this once. */
export type SecondFactorStep = { setup: TotpSetupDto } | { codes: string[] }

interface SecondFactorDialogProps {
  step: SecondFactorStep | undefined
  onStep: (step: SecondFactorStep | undefined) => void
}

export function SecondFactorDialog({ step, onStep }: SecondFactorDialogProps) {
  const showsCodes = step !== undefined && 'codes' in step
  return (
    <Dialog
      open={step !== undefined}
      onOpenChange={(open) => !open && onStep(undefined)}
    >
      <DialogContent
        aria-describedby={undefined}
        // The codes are not shown again: a click beside them must not lose them.
        onInteractOutside={(event) => showsCodes && event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>
            {showsCodes ? 'Codes de secours' : 'Scannez avec votre app'}
          </DialogTitle>
        </DialogHeader>
        {step && 'setup' in step && (
          <SetUpForm
            setup={step.setup}
            onCodes={(codes) => onStep({ codes })}
          />
        )}
        {step && 'codes' in step && (
          <RecoveryCodes codes={step.codes} onDone={() => onStep(undefined)} />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface SetUpFormProps {
  setup: TotpSetupDto
  onCodes: (codes: string[]) => void
}

function SetUpForm({ setup, onCodes }: SetUpFormProps) {
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    const { data, response } = await secondFactorControllerTurnOn({
      body: { code },
    })
    setPending(false)
    if (data) onCodes(data.codes)
    else toast.error(codeErrorMessage(response))
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <QrCode text={setup.uri} label="QR code à scanner" />
      <div className="flex justify-center gap-2">
        {/* On the phone itself, there is nothing to scan it with. */}
        <Button asChild size="sm" variant="secondary" className="sm:hidden">
          <a href={setup.uri}>Ouvrir mon app</a>
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          outline
          onClick={() => copy(setup.secret)}
        >
          Copier la clé
        </Button>
      </div>
      <CodeInput id="second-factor-code" value={code} onChange={setCode} />
      <Button
        type="submit"
        fullWidth
        loading={pending}
        disabled={code.length < CODE_LENGTH}
      >
        Activer
      </Button>
    </form>
  )
}

interface RecoveryCodesProps {
  codes: string[]
  onDone: () => void
}

function RecoveryCodes({ codes, onDone }: RecoveryCodesProps) {
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">
        Affichés une seule fois, pour le jour où vous perdez votre téléphone.
      </p>
      <ul className="bg-muted grid grid-cols-2 gap-2 rounded-lg px-2 py-4 text-center font-mono text-sm whitespace-nowrap">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          outline
          className="flex-1"
          onClick={() => copy(codes.join('\n'))}
        >
          Copier
        </Button>
        <Button className="flex-1" onClick={onDone}>
          C’est noté
        </Button>
      </div>
    </div>
  )
}
