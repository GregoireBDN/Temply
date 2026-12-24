import { APP_NAME } from '#/lib/pwa/manifest'
import { cn } from '@temply/ui/lib/utils'

// Each copy covers the one below, with a gap the colour of the page around it.
const GAP =
  '[paint-order:stroke_fill] [-webkit-text-stroke:0.055em_var(--background)]'
const COPIES = [
  'translate-[0.15em] text-[color-mix(in_oklab,var(--primary)_25%,var(--background))]',
  `translate-[0.075em] text-[color-mix(in_oklab,var(--primary)_50%,var(--background))] ${GAP}`,
  `relative text-primary ${GAP}`,
]

/** The app's name in three copies, like the logo, in the current theme. */
export function Wordmark({
  name = APP_NAME,
  className,
}: {
  /** Another app's name, written the same way. */
  name?: string
  className?: string
}) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'mr-[0.15em] mb-[0.15em] inline-grid font-bold leading-none tracking-normal whitespace-pre select-none',
        className,
      )}
    >
      {COPIES.map((copy) => (
        <span
          key={copy}
          aria-hidden
          className={cn('col-start-1 row-start-1', copy)}
        >
          {name}
        </span>
      ))}
    </span>
  )
}
