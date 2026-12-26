import { secondFactorControllerRenewRecoveryCodes } from '@temply/api-client'
import { Screen, SkeletonList } from '@temply/ui-native'
import { RecoveryCodes } from '@/components/settings'
import { useOnce } from '@/lib/use-once'

const renew = () => secondFactorControllerRenewRecoveryCodes()

/** New recovery codes: the old ones stop working. */
export default function RecoveryCodesScreen() {
  const renewed = useOnce(renew, 'Les codes n’ont pas été renouvelés')
  return (
    <Screen>
      {renewed ? (
        <RecoveryCodes codes={renewed.codes} />
      ) : (
        <SkeletonList rows={4} />
      )}
    </Screen>
  )
}
