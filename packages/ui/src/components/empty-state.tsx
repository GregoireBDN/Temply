import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'

import { cn } from '../lib/utils'

const discVariants = cva(
  'flex shrink-0 items-center justify-center rounded-full [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      tone: {
        primary: 'bg-primary/12 text-primary',
        muted: 'bg-muted text-muted-foreground',
        destructive: 'bg-destructive/12 text-destructive',
      },
      size: {
        default: 'size-20 [&_svg]:size-9',
        sm: 'size-14 [&_svg]:size-6',
      },
    },
    defaultVariants: { tone: 'primary', size: 'default' },
  },
)

type EmptyStateProps = Omit<React.ComponentProps<'div'>, 'title'> &
  VariantProps<typeof discVariants> & {
    /** A lucide icon, drawn in the disc. */
    icon?: React.ReactNode
    /** A few words saying what is missing: « Aucun message ». */
    title: React.ReactNode
    /** One short line of facts, only when the title is not enough. */
    note?: React.ReactNode
    /** The button that fixes it. */
    action?: React.ReactNode
    /** `h1` when it is the whole page. */
    heading?: 'h1' | 'h2' | 'h3'
  }

/**
 * What a screen or a card shows when it has nothing to list: an icon, a few
 * words, one action. Use `size="sm"` inside a card.
 */
function EmptyState({
  icon,
  title,
  note,
  action,
  tone,
  size,
  heading: Heading = 'h2',
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'flex w-full min-w-0 flex-1 flex-col items-center justify-center text-center',
        size === 'sm' ? 'gap-3 p-4' : 'gap-4 p-6',
        className,
      )}
      {...props}
    >
      {icon ? (
        <span aria-hidden className={discVariants({ tone, size })}>
          {icon}
        </span>
      ) : null}
      <div className="max-w-sm min-w-0 space-y-1 text-balance">
        <Heading
          className={cn(
            'font-heading font-semibold tracking-tight',
            size === 'sm' ? 'text-base' : 'text-xl',
          )}
        >
          {title}
        </Heading>
        {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
      </div>
      {action}
    </div>
  )
}

export { EmptyState, type EmptyStateProps }
