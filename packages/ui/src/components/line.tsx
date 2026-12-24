import * as React from 'react'

import { cn } from '../lib/utils'
import { Button, type ButtonProps } from './button'

/** The lines of a screen, one under the other, a hairline between two. */
function Lines({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="lines"
      className={cn('divide-y divide-border', className)}
      {...props}
    />
  )
}

type LineProps = Omit<React.ComponentProps<'div'>, 'title'> & {
  /** What it is: « Nom », or the date of a note. */
  label: React.ReactNode
  /** What can be done with it: a `LineAction`, a `Switch`. */
  action?: React.ReactNode
}

/** The text a line shows, at the size it is also typed in. */
const lineText =
  'text-[23px] leading-[1.25] font-semibold tracking-[-0.025em] sm:text-[32px]'

/** One thing: its name, its value in large, and what can be done with it. */
function Line({ label, action, children, className, ...props }: LineProps) {
  const id = React.useId()
  return (
    <div
      role="group"
      aria-labelledby={id}
      data-slot="line"
      className={cn(
        // On a phone, a long action goes under the value instead of crushing it.
        'flex flex-wrap items-center justify-end gap-x-4 py-3 sm:grid sm:gap-x-6 sm:min-h-[84px] sm:grid-cols-[230px_minmax(0,1fr)_auto]',
        className,
      )}
      {...props}
    >
      <div
        id={id}
        className="w-full text-[16px] text-muted-foreground sm:w-auto sm:text-[19px]"
      >
        {label}
      </div>
      <div
        className={cn(
          lineText,
          'flex min-h-[44px] min-w-0 flex-1 basis-[130px] flex-col justify-center [overflow-wrap:anywhere]',
          !action && 'sm:col-span-2',
        )}
      >
        {children}
      </div>
      {action}
    </div>
  )
}

const lineAction =
  'h-auto min-h-[44px] rounded-sm border-0 p-0 text-[16px] font-medium text-current underline decoration-2 underline-offset-6 hover:decoration-4 sm:text-[19px]'

/** What can be done with a line: an underlined word. */
function LineAction({ className, ...props }: ButtonProps) {
  return (
    <Button
      variant="secondary"
      link
      type={props.asChild ? undefined : 'button'}
      className={cn(lineAction, className)}
      {...props}
    />
  )
}

/** Typed where the value stands, at the same size: nothing moves. */
function LineInput({ className, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      data-slot="line-input"
      className={cn(
        lineText,
        'min-h-[44px] w-full min-w-0 rounded-none bg-transparent caret-primary outline-none placeholder:font-medium placeholder:text-muted-foreground focus-visible:shadow-[0_3px_0_var(--primary)] aria-invalid:shadow-[0_3px_0_var(--destructive)]',
        className,
      )}
      {...props}
    />
  )
}

type LineChoiceProps<T extends string> = {
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}

/** A few words to choose from, the chosen one underlined. */
function LineChoice<T extends string>({
  value,
  options,
  onChange,
}: LineChoiceProps<T>) {
  return (
    <div className="flex flex-wrap gap-x-5 sm:gap-x-8">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-[44px] min-w-[44px] cursor-pointer rounded-sm text-left font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:font-semibold aria-pressed:text-foreground aria-pressed:underline aria-pressed:decoration-primary aria-pressed:decoration-4 aria-pressed:underline-offset-8"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

type LineSelectProps<T extends string> = LineChoiceProps<T> & {
  /** What is chosen, for a screen reader: « Trier ». */
  label: string
  className?: string
}

/** A choice that shows only its value, as an underlined word: an order. */
function LineSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: LineSelectProps<T>) {
  return (
    <select
      aria-label={label}
      data-slot="line-select"
      value={value}
      onChange={({ target }) => onChange(target.value as T)}
      className={cn(
        lineAction,
        'cursor-pointer appearance-none bg-transparent outline-none [field-sizing:content] focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
    >
      {options.map((option) => (
        <option
          key={option.value}
          value={option.value}
          className="bg-popover text-popover-foreground"
        >
          {option.label}
        </option>
      ))}
    </select>
  )
}

export {
  Line,
  LineAction,
  LineChoice,
  LineInput,
  LineSelect,
  Lines,
  type LineProps,
}
