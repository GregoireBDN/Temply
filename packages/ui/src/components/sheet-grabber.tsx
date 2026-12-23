'use client'

import { Dialog as SheetPrimitive } from 'radix-ui'
import * as React from 'react'

import {
  closesOnRelease,
  DRAG_SLOP_PX,
  dragOffset,
  SLIDE_OUT_EASE,
  slideOutMs,
  SPRING,
  SPRING_MS,
} from '../lib/sheet-drag'
import { cn } from '../lib/utils'

/** Where a finger can take the sheet; its content scrolls as usual. */
const DRAG_ZONE = '[data-slot=sheet-grabber],[data-slot=sheet-header]'

/** A control inside the zone stays a control: no drag starts on it. */
const CONTROL =
  'button:not([data-slot=sheet-grabber]),a,input,select,textarea,[role=switch]'

/** A finger held still this long before letting go is no flick (ms). */
const FLICK_FRESH_MS = 80

type Drag = {
  pointer: number
  start: number
  lastY: number
  lastT: number
  velocity: number
  moved: boolean
}

/** Draws the sheet at a vertical offset, the veil behind fading with it. */
function sheetMover(sheet: HTMLElement) {
  const before = sheet.previousElementSibling
  const overlay =
    before instanceof HTMLElement && before.dataset['slot'] === 'sheet-overlay'
      ? before
      : null
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const mover = {
    offset: 0,
    still,
    /** `transition` is null while the finger holds the sheet. */
    place(y: number, transition: string | null) {
      mover.offset = y
      const motion = transition && !still ? transition : null
      sheet.style.transition = motion ? `transform ${motion}` : 'none'
      sheet.style.transform = y === 0 ? '' : `translate3d(0, ${y}px, 0)`
      if (!overlay) return
      overlay.style.transition = motion ? `opacity ${motion}` : 'none'
      const faded = 1 - y / Math.max(1, sheet.offsetHeight)
      overlay.style.opacity = y > 0 ? String(Math.max(0, faded)) : ''
    },
    rest() {
      sheet.style.transition = ''
      if (overlay) overlay.style.transition = ''
    },
  }
  return mover
}

type Mover = ReturnType<typeof sheetMover>

function springBack(mover: Mover) {
  mover.place(0, SPRING)
  window.setTimeout(() => {
    if (mover.offset === 0) mover.rest()
  }, SPRING_MS)
}

/**
 * Slides the sheet out, then closes it through its grabber, so
 * `onOpenChange` runs as for a tap. A sheet its owner keeps open comes back.
 */
function slideOut(
  { sheet, grabber }: { sheet: HTMLElement; grabber: HTMLElement },
  mover: Mover,
  velocity: number,
) {
  const target = sheet.offsetHeight
  const ms = mover.still ? 0 : slideOutMs(target - mover.offset, velocity)
  mover.place(target, `${ms}ms ${SLIDE_OUT_EASE}`)
  window.setTimeout(() => {
    // Off screen already: no exit animation from where it was.
    sheet.toggleAttribute('data-dragged-out', true)
    grabber.click()
    requestAnimationFrame(() => {
      if (!sheet.isConnected || sheet.dataset['state'] !== 'open') return
      sheet.toggleAttribute('data-dragged-out', false)
      springBack(mover)
    })
  }, ms)
}

function startsDrag(event: PointerEvent): boolean {
  if (event.pointerType === 'mouse' && event.button !== 0) return false
  const target = event.target
  if (!(target instanceof Element) || !target.closest(DRAG_ZONE)) return false
  return !target.closest(CONTROL)
}

/** The vertical translation the sheet is drawn at now, mid-spring too. */
function drawnOffset(sheet: HTMLElement): number {
  const { transform } = getComputedStyle(sheet)
  return transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42
}

function dragHandlers(sheet: HTMLElement, grabber: HTMLElement) {
  const mover = sheetMover(sheet)
  let drag: Drag | null = null

  const down = (event: PointerEvent) => {
    if (drag || !startsDrag(event)) return
    // Caught mid-spring: from where it is drawn now.
    const now = drawnOffset(sheet)
    mover.place(now, null)
    drag = {
      pointer: event.pointerId,
      start: event.clientY - now,
      lastY: event.clientY,
      lastT: event.timeStamp,
      velocity: 0,
      moved: now !== 0,
    }
  }

  const move = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return
    const delta = event.clientY - drag.start
    if (!drag.moved) {
      if (Math.abs(delta) < DRAG_SLOP_PX) return
      drag.moved = true
      // From here, not from the touch: no jump of the slop.
      drag.start += Math.sign(delta) * DRAG_SLOP_PX
      // Held by the sheet: the click that follows is no tap on the grabber.
      sheet.setPointerCapture(event.pointerId)
    }
    const elapsed = event.timeStamp - drag.lastT
    if (elapsed > 0) {
      // Smoothed: one jittery event does not make or break a flick.
      const instant = (event.clientY - drag.lastY) / elapsed
      drag.velocity = 0.7 * instant + 0.3 * drag.velocity
      drag.lastY = event.clientY
      drag.lastT = event.timeStamp
    }
    mover.place(dragOffset(event.clientY - drag.start), null)
  }

  const up = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return
    const { moved, velocity, lastT } = drag
    drag = null
    if (!moved) return mover.rest()
    const fresh = event.timeStamp - lastT < FLICK_FRESH_MS ? velocity : 0
    const height = sheet.offsetHeight
    if (closesOnRelease({ offset: mover.offset, height, velocity: fresh })) {
      slideOut({ sheet, grabber }, mover, fresh)
    } else {
      springBack(mover)
    }
  }

  return { down, move, up }
}

function useDragToClose(grabber: HTMLButtonElement | null) {
  React.useEffect(() => {
    const sheet = grabber?.closest<HTMLElement>('[data-slot=sheet-content]')
    if (!grabber || !sheet) return
    const { down, move, up } = dragHandlers(sheet, grabber)
    sheet.addEventListener('pointerdown', down)
    sheet.addEventListener('pointermove', move)
    sheet.addEventListener('pointerup', up)
    sheet.addEventListener('pointercancel', up)
    return () => {
      sheet.removeEventListener('pointerdown', down)
      sheet.removeEventListener('pointermove', move)
      sheet.removeEventListener('pointerup', up)
      sheet.removeEventListener('pointercancel', up)
    }
  }, [grabber])
}

/**
 * The handle at the top of a bottom sheet, in place of the ✕. The sheet
 * follows the finger from it or from its header, and closes when let go far
 * enough or flicked down. The handle is also the « Fermer » button, for a
 * tap, the keyboard and screen readers.
 */
export function SheetGrabber() {
  const [grabber, setGrabber] = React.useState<HTMLButtonElement | null>(null)
  useDragToClose(grabber)
  return (
    <SheetPrimitive.Close asChild>
      <button
        ref={setGrabber}
        type="button"
        data-slot="sheet-grabber"
        aria-label="Fermer"
        className={cn(
          'absolute inset-x-0 top-0 z-10 mx-auto flex h-[44px] w-[96px] justify-center pt-[10px]',
          'cursor-grab touch-none outline-none select-none active:cursor-grabbing',
          'focus-visible:[&>span]:ring-3 focus-visible:[&>span]:ring-ring/50',
        )}
      >
        <span
          aria-hidden
          className="h-[5px] w-[40px] rounded-full bg-foreground/25"
        />
      </button>
    </SheetPrimitive.Close>
  )
}
