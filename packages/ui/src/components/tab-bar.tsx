import { Slot } from 'radix-ui'
import * as React from 'react'

import { cn } from '../lib/utils'

type TabBarProps = React.ComponentProps<'nav'>

/**
 * The phone's navigation, at the bottom of the screen: two to five places of
 * the same width, clear of the home indicator. Give it an `aria-label`, and
 * leave its height free at the end of the page. Usually `md:hidden`.
 */
function TabBar({ className, children, ...props }: TabBarProps) {
  return (
    <nav
      data-slot="tab-bar"
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/85 backdrop-blur-lg',
        'pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]',
        className,
      )}
      {...props}
    >
      <ul className="mx-auto grid max-w-[448px] auto-cols-fr grid-flow-col">
        {React.Children.toArray(children).map((child, index) => (
          <li key={index} className="min-w-0">
            {child}
          </li>
        ))}
      </ul>
    </nav>
  )
}

type TabBarLinkProps = Omit<React.ComponentProps<'a'>, 'children'> & {
  icon: React.ReactNode
  /** One word, shown under the icon. */
  label: string
  /** The page shown, or one reached from this tab. */
  active?: boolean
  /** Something waiting behind the tab; nothing is shown at 0. */
  count?: number
  /** What `count` counts, for screen readers: « messages non lus ». */
  countLabel?: string
  /** Renders the child, a router `Link`, instead of an `<a>`. */
  asChild?: boolean
  children?: React.ReactElement
}

const MAX_COUNT = 99

function TabBarCount({ count, label }: { count: number; label?: string }) {
  return (
    <span className="absolute -top-[4px] left-1/2 ml-[6px] min-w-[16px] rounded-full bg-destructive px-[4px] text-center text-[10px] leading-[16px] font-semibold text-destructive-foreground tabular-nums">
      {count > MAX_COUNT ? `${MAX_COUNT}+` : count}
      {label ? <span className="sr-only"> {label}</span> : null}
    </span>
  )
}

function TabBarLink({
  icon,
  label,
  active = false,
  count = 0,
  countLabel,
  asChild = false,
  className,
  children,
  ...props
}: TabBarLinkProps) {
  const Comp = asChild ? Slot.Root : 'a'
  const content = (
    <>
      <span className="relative flex w-full justify-center [&_svg]:size-[24px]">
        {icon}
        {count > 0 ? <TabBarCount count={count} label={countLabel} /> : null}
      </span>
      <span className="w-full truncate text-center text-[11px] leading-[16px] font-medium">
        {label}
      </span>
    </>
  )
  return (
    <Comp
      data-slot="tab-bar-link"
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-[56px] w-full flex-col items-center justify-center gap-0.5 px-0.5 no-underline select-none',
        'text-muted-foreground transition-colors aria-[current=page]:text-primary',
        'rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset',
        className,
      )}
      {...props}
    >
      {asChild && children
        ? React.cloneElement(children, undefined, content)
        : content}
    </Comp>
  )
}

export { TabBar, TabBarLink, type TabBarLinkProps, type TabBarProps }
