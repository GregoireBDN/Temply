import type { ReactNode } from 'react'
import { ScreenTitle } from './ScreenTitle'

/** The column of a signed-in screen: its name, then its cards. */
export function Screen({
  title,
  action,
  children,
}: {
  title: ReactNode
  /** What is done from here, beside the name. */
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <main className="mx-auto w-full max-w-[680px] flex-1 px-4 pt-5 pb-10 sm:pt-9">
      <ScreenTitle action={action}>{title}</ScreenTitle>
      <div className="space-y-6">{children}</div>
    </main>
  )
}
