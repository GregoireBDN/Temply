import {
  secondFactorControllerStatus,
  secondFactorControllerTurnOff,
} from '@temply/api-client'
import { Line, LineAction, Rows } from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { confirmThen, succeeded } from '@/lib/refusals'
import { useSetting } from '@/lib/use-setting'
import { UnreadLine } from './line-states'

const LABEL = 'Double vérification'

const read = () => secondFactorControllerStatus()

/** A code of an authenticator app after the password. */
export function SecondFactorLines() {
  const router = useRouter()
  const { data: status, failed, load } = useSetting(read)
  if (!status)
    return <UnreadLine label={LABEL} failed={failed} onRetry={load} />

  async function turnOff() {
    succeeded(
      await secondFactorControllerTurnOff(),
      'La double vérification est toujours active',
    )
    await load()
  }

  if (!status.enabled)
    return (
      <Line
        label={LABEL}
        action={
          <LineAction
            label="Activer la double vérification"
            onPress={() => router.push('/settings/second-factor')}
          >
            Activer
          </LineAction>
        }
      >
        Désactivée
      </Line>
    )
  const left = status.recoveryCodesLeft
  return (
    <Rows>
      <Line
        label={LABEL}
        action={
          <LineAction
            label="Désactiver la double vérification"
            onPress={() =>
              confirmThen(
                {
                  title: 'Désactiver la double vérification ?',
                  message: 'Le mot de passe suffira pour se connecter.',
                  action: 'Désactiver',
                },
                turnOff,
              )
            }
          >
            Désactiver
          </LineAction>
        }
      >
        Activée
      </Line>
      <Line
        label="Codes de secours"
        action={
          <LineAction
            label="Renouveler les codes de secours"
            onPress={() => router.push('/settings/recovery-codes')}
          >
            Renouveler
          </LineAction>
        }
      >
        {`${left} ${left > 1 ? 'restants' : 'restant'}`}
      </Line>
    </Rows>
  )
}
