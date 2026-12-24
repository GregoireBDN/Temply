import { Line, LineAction, Skeleton } from '@temply/ui'

/** A setting still being read, at the size it will have. */
export function LoadingLine({ label }: { label: string }) {
  return (
    <Line label={label} aria-busy>
      <Skeleton className="h-7 w-48 max-w-full" />
    </Line>
  )
}

/** A setting that could not be read. */
export function FailedLine({
  label,
  onRetry,
}: {
  label: string
  onRetry: () => Promise<void>
}) {
  return (
    <Line
      label={label}
      action={<LineAction onClick={onRetry}>Réessayer</LineAction>}
    >
      Indisponible
    </Line>
  )
}
