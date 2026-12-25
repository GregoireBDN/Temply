import { Line, LineAction, Skeleton } from '@temply/ui-native'

const VALUE_HEIGHT = 22

/** A setting being read, or that could not be, at the size it will have. */
export function UnreadLine({
  label,
  failed,
  onRetry,
}: {
  label: string
  failed: boolean
  onRetry: () => Promise<void>
}) {
  if (failed)
    return (
      <Line
        label={label}
        action={<LineAction onPress={onRetry}>Réessayer</LineAction>}
      >
        Indisponible
      </Line>
    )
  return (
    <Line label={label}>
      <Skeleton width="60%" height={VALUE_HEIGHT} />
    </Line>
  )
}
