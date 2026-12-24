import * as React from 'react'

import { cn } from '../lib/utils'

type Bar = {
  label: string
  value: number
  /** `current` stands out; `ahead` has not happened yet and shows no value. */
  state?: 'current' | 'ahead'
}

type BarChartProps = Omit<React.ComponentProps<'ol'>, 'children'> & {
  /** For screen readers: what the bars count. */
  'aria-label': string
  /** Up to about twelve: each one keeps its value and its name. */
  bars: readonly Bar[]
  format?: (value: number) => string
}

const FULL_PX = 96
/** A zero still shows where its bar stands. */
const ZERO_PX = 4
const AHEAD_PX = 26

/** A few values side by side, each written above its bar: no axis to read. */
function BarChart({
  bars,
  format = String,
  className,
  ...props
}: BarChartProps) {
  const highest = Math.max(1, ...bars.map(({ value }) => value))
  return (
    <ol
      data-slot="bar-chart"
      className={cn(
        'flex items-end gap-[6px] text-[14px] sm:gap-[8px]',
        className,
      )}
      {...props}
    >
      {bars.map(({ label, value, state }) => {
        const ahead = state === 'ahead'
        const height = Math.max(ZERO_PX, (value / highest) * FULL_PX)
        return (
          <li
            key={label}
            aria-current={state === 'current' ? 'true' : undefined}
            className="flex min-w-0 flex-1 flex-col-reverse items-center gap-[6px]"
          >
            <span
              className={cn(
                'whitespace-nowrap',
                state === 'current' ? 'font-semibold' : 'text-muted-foreground',
              )}
            >
              {label}
            </span>
            <span
              aria-hidden
              style={{ height: ahead ? AHEAD_PX : height }}
              className={cn(
                'w-full rounded-[8px]',
                ahead && 'border-2 border-dashed border-muted-foreground/25',
                state === 'current' && 'bg-primary',
                !state && 'bg-primary/25',
                !ahead && value === 0 && 'rounded-full',
              )}
            />
            {!ahead && (
              <span className="font-semibold tabular-nums">
                {format(value)}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export { BarChart, type Bar, type BarChartProps }
