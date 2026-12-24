import { Dialog, DialogContent, SheetContent, useIsMobile } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'
import type { FormEventHandler, ReactNode } from 'react'

/**
 * Where something is written: a window on a computer, on a phone a panel from
 * the bottom, in reach of the thumb. Its title is a `DialogTitle`.
 */
export function WritingPanel({
  onClose,
  onSubmit,
  typing = true,
  children,
}: {
  onClose: () => void
  onSubmit: FormEventHandler
  /** False when it opens for something else: no keyboard over the panel. */
  typing?: boolean
  children: ReactNode
}) {
  const isMobile = useIsMobile()
  const form = (
    <form
      onSubmit={onSubmit}
      className={cn('grid gap-[16px]', isMobile && 'px-4 pt-[36px] pb-4')}
    >
      {children}
    </form>
  )
  const content = {
    'aria-describedby': undefined,
    onOpenAutoFocus: (event: Event) => {
      if (typing) return
      event.preventDefault()
      // Still inside, for the keyboard and the screen readers.
      ;(event.currentTarget as HTMLElement).focus()
    },
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      {isMobile ? (
        <SheetContent side="bottom" {...content}>
          {form}
        </SheetContent>
      ) : (
        <DialogContent
          {...content}
          className="rounded-[20px] p-[20px] sm:max-w-[520px]"
        >
          {form}
        </DialogContent>
      )}
    </Dialog>
  )
}
