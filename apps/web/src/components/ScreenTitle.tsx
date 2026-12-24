import type { ReactNode } from 'react'

/** The name of a signed-in screen. */
export function ScreenTitle({
  children,
  action,
}: {
  children: ReactNode
  /** What is done from here, beside the name. */
  action?: ReactNode
}) {
  return (
    <div className="mb-5 flex min-h-[44px] flex-wrap items-center justify-between gap-x-6">
      <h1 className="min-w-0 text-[32px] leading-[1.15] font-semibold tracking-[-0.03em]">
        {children}
      </h1>
      {action}
    </div>
  )
}
