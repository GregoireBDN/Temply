import type { ReactNode } from 'react'

/** The name of a signed-in screen: the header's band, continued. */
export function ScreenTitle({
  children,
  action,
}: {
  children: ReactNode
  /** One link beside the name. */
  action?: ReactNode
}) {
  return (
    <div className="bg-primary text-primary-foreground">
      <div className="page-wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-3 px-4 pt-6 pb-6 sm:px-10 sm:pt-9 sm:pb-9">
        <h1 className="min-w-0 text-[min(52px,14.5vw)] leading-[0.95] font-semibold tracking-[-0.045em] sm:text-[80px] lg:text-[108px]">
          {children}
        </h1>
        {action}
      </div>
    </div>
  )
}
