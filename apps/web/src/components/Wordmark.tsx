import { APP_NAME } from '#/lib/pwa/manifest'
import { cn } from '@temply/ui/lib/utils'

// Each copy covers the one below, with a gap the colour of what is around it.
const GAP =
  '[paint-order:stroke_fill] [-webkit-text-stroke:0.055em_var(--paper)]'
const COPIES = [
  'translate-[0.15em] text-[color-mix(in_oklab,var(--ink)_25%,var(--paper))]',
  `translate-[0.075em] text-[color-mix(in_oklab,var(--ink)_50%,var(--paper))] ${GAP}`,
  `relative text-[var(--ink)] ${GAP}`,
]
const ON = {
  background: '[--ink:var(--primary)] [--paper:var(--background)]',
  primary: '[--ink:var(--primary-foreground)] [--paper:var(--primary)]',
}

/** The app's name in three copies, like the logo, in the current theme. */
export function Wordmark({
  name = APP_NAME,
  on = 'background',
  className,
}: {
  /** Another app's name, written the same way. */
  name?: string
  /** The colour it is written on. */
  on?: keyof typeof ON
  className?: string
}) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'mr-[0.15em] mb-[0.15em] inline-grid font-bold leading-none tracking-normal whitespace-pre select-none',
        ON[on],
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
