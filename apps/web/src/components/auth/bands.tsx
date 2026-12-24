import type { ComponentProps, ReactNode } from 'react'
import { ArrowRightIcon } from 'lucide-react'
import { Button, Spinner } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'

/** The three copies of the logo, from the front one to the back one. */
const TONES = {
  front:
    'bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary)_92%,var(--foreground))]',
  middle:
    'bg-[color-mix(in_oklab,var(--primary)_50%,var(--background))] hover:bg-[color-mix(in_oklab,var(--primary)_60%,var(--background))]',
  back: 'bg-[color-mix(in_oklab,var(--primary)_22%,var(--background))]',
}
export type Tone = keyof typeof TONES

const INSIDE = 'page-wrap px-4 sm:px-10'
const TITLE =
  'text-[34px] leading-none font-semibold tracking-[-0.035em] sm:text-[min(72px,9svh)]'

/** Text to click inside a band, 44px high to the finger. */
export function BandLink({ className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex min-h-[44px] cursor-pointer items-center rounded-sm text-[16px] font-medium underline decoration-2 underline-offset-6 outline-current hover:decoration-4 focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-[19px]',
        className,
      )}
      {...props}
    />
  )
}

/** The main button of a form: ink, since the band already has the colour. */
export function BandSubmit(props: ComponentProps<typeof Button>) {
  return (
    <Button
      type="submit"
      size="xl"
      fullWidth
      className="bg-foreground text-background hover:bg-foreground/85"
      {...props}
    />
  )
}

/** The name of the screen, in the front band. */
export function TitleBand({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="bg-primary text-primary-foreground flex flex-1 items-center">
      <div
        className={cn(
          INSIDE,
          'flex flex-col justify-between gap-x-10 py-3 sm:flex-row sm:items-center',
        )}
      >
        <h1 className={TITLE}>{title}</h1>
        {children}
      </div>
    </div>
  )
}

interface WayProps {
  tone: Tone
  title: string
  /** What it asks for, when it is alone in its band. */
  hint?: string
  busy?: boolean
}

function WayContent({ title, hint, busy }: Omit<WayProps, 'tone'>) {
  return (
    <span
      className={cn(
        INSIDE,
        'flex items-center justify-between gap-4 py-3',
        !hint && 'max-sm:pr-0',
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col justify-between gap-x-8 gap-y-1 lg:flex-row lg:items-center">
        <span
          className={cn(
            TITLE,
            'whitespace-nowrap',
            !hint && 'text-[19px] sm:text-[28px] lg:text-[40px]',
          )}
        >
          {title}
        </span>
        {hint && <span className="text-[16px] sm:text-[21px]">{hint}</span>}
      </span>
      {busy ? (
        <Spinner className="size-6 shrink-0 sm:size-8" />
      ) : (
        <ArrowRightIcon
          aria-hidden
          className={cn('size-6 shrink-0 sm:size-8', !hint && 'max-lg:hidden')}
        />
      )}
    </span>
  )
}

const wayClass = (tone: Tone) =>
  cn(
    'flex flex-1 cursor-pointer items-center text-left -outline-offset-6 outline-current transition-colors focus-visible:outline-3 disabled:cursor-default motion-reduce:transition-none',
    TONES[tone],
  )

/** A way in that is the whole band. */
export function WayButton({
  onClick,
  ...way
}: WayProps & { onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={way.busy}
      onClick={onClick}
      className={wayClass(way.tone)}
    >
      <WayContent {...way} />
    </button>
  )
}

export function WayLink({ href, ...way }: WayProps & { href: string }) {
  return (
    <a
      href={href}
      aria-label={`Continuer avec ${way.title}`}
      className={wayClass(way.tone)}
    >
      <WayContent {...way} />
    </a>
  )
}

/** The band where one types. */
export function FormBand({
  title,
  aside,
  children,
}: {
  /** Only next to other ways in: otherwise `TitleBand` says it. */
  title?: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section
      className={cn(
        'flex flex-[1.8] items-center [&_[data-slot=input-otp-slot]]:bg-card',
        TONES.back,
      )}
    >
      <div
        className={cn(
          INSIDE,
          'grid items-center gap-x-10 gap-y-2 py-3 sm:py-5',
          title && 'lg:grid-cols-[1fr_1.4fr]',
        )}
      >
        {title && (
          <div className="flex items-center justify-between lg:flex-col lg:items-start lg:gap-2">
            <h2 className={TITLE}>{title}</h2>
            {aside}
          </div>
        )}
        {children}
      </div>
    </section>
  )
}
