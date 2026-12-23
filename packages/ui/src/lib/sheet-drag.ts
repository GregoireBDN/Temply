/**
 * Sliding a bottom sheet down to close it: the maths of the gesture, kept
 * apart from the DOM.
 */

/** How long a sheet takes to spring back (ms). */
export const SPRING_MS = 420

/** The curve a sheet springs back with, as iOS sheets do. */
export const SPRING = `${SPRING_MS}ms cubic-bezier(0.32, 0.72, 0, 1)`

/** A slide out starts at the finger's speed and slows down. */
export const SLIDE_OUT_EASE = 'cubic-bezier(0.2, 0.6, 0.35, 1)'

/** A finger moving less than this is a tap, not a drag (px). */
export const DRAG_SLOP_PX = 4

/** A flick faster than this closes the sheet, however short (px/ms). */
const FLICK_PX_PER_MS = 0.5

/** Letting go past this share of the height, or this distance, closes it. */
const CLOSE_RATIO = 0.3
const CLOSE_PX = 140

/** The furthest a sheet can be pulled up (px). */
const MAX_PULL_UP_PX = 24

/** About as long as the finger would take to cover the rest, within bounds. */
export function slideOutMs(distance: number, velocity: number): number {
  const speed = Math.max(velocity, 1.2)
  return Math.round(Math.min(320, Math.max(160, (distance / speed) * 1.6)))
}

/** Follows the finger 1:1 downwards; upwards it resists more and more. */
export function dragOffset(delta: number): number {
  if (delta >= 0) return delta
  return -Math.min(MAX_PULL_UP_PX, Math.pow(-delta, 0.6))
}

/** Whether letting go closes the sheet: dragged far enough, or flicked down. */
export function closesOnRelease({
  offset,
  height,
  velocity,
}: {
  offset: number
  height: number
  velocity: number
}): boolean {
  if (offset <= 0) return false
  if (velocity > FLICK_PX_PER_MS) return true
  return offset > Math.min(height * CLOSE_RATIO, CLOSE_PX)
}
