import * as React from 'react'

import { surface } from '../lib/surface'
import { cn } from '../lib/utils'
import { Button, type ButtonProps } from './button'

type LinesProps = Omit<React.ComponentProps<'section'>, 'title'> & {
  /** What these lines have in common, above the card: « Connexion ». */
  title?: React.ReactNode
}

/** Lines that go together, in one card, a hairline between two. */
function Lines({ title, className, children, ...props }: LinesProps) {
  const id = React.useId()
  return (
    <section
      data-slot="lines"
      aria-labelledby={title ? id : undefined}
      className={className}
      {...props}
    >
      {title && (
        <h2
          id={id}
          className="mb-2 px-1 font-sans text-[15px] font-normal tracking-normal text-muted-foreground"
        >
          {title}
        </h2>
      )}
      <div className={cn(surface, 'divide-y divide-border px-4 sm:px-5')}>
        {children}
      </div>
    </section>
  )
}

type LineProps = Omit<React.ComponentProps<'div'>, 'title'> & {
  /** What it is: « Nom », or « Cet appareil ». */
  label: React.ReactNode
  /** What can be done with it: a `LineAction`, a `Switch`. */
  action?: React.ReactNode
}

/** The text a line shows, at the size it is also typed in. */
const lineText = 'text-[17px] leading-[1.35] font-medium'

/** One thing: its name, its value, and what can be done with it. */
function Line({ label, action, children, className, ...props }: LineProps) {
  const id = React.useId()
  return (
    <div
      role="group"
      aria-labelledby={id}
      data-slot="line"
      className={cn(
        // A long action goes under the value instead of crushing it.
        'flex min-h-[68px] flex-wrap items-center justify-end gap-x-4 py-2.5',
        className,
      )}
      {...props}
    >
      <div className="min-w-0 flex-1 basis-[110px]">
        <div
          id={id}
          className="text-[14px] leading-[1.35] text-muted-foreground"
        >
          {label}
        </div>
        <div className={cn(lineText, '[overflow-wrap:anywhere]')}>
          {children}
        </div>
      </div>
      {action}
    </div>
  )
}

const lineAction =
  'h-auto min-h-[44px] -mr-1 rounded-md border-0 px-1 py-0 text-[16px] font-medium text-primary hover:text-primary'

/** What can be done with a line: a word in the colour of the actions. */
function LineAction({ className, ...props }: ButtonProps) {
  return (
    <Button
      variant="primary"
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
        'block h-[1.35em] w-full min-w-0 rounded-none bg-transparent p-0 caret-primary outline-none placeholder:text-muted-foreground focus-visible:shadow-[0_2px_0_var(--primary)] aria-invalid:shadow-[0_2px_0_var(--destructive)]',
        className,
      )}
      {...props}
    />
  )
}

export { Line, LineAction, LineInput, Lines, type LineProps, type LinesProps }
