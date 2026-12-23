/**
 * Grows the hit area of a small control to 44×44 px with an invisible
 * ::after, without changing its look or its layout. The control must be
 * positioned (`relative`, `absolute`…).
 */
export const touchTarget =
  "after:absolute after:inset-[min(0px,calc((100%-44px)/2))] after:content-['']"

/** The same on touch screens only, for a control that may sit in a dense row. */
export const coarseTouchTarget =
  "pointer-coarse:after:absolute pointer-coarse:after:inset-[min(0px,calc((100%-44px)/2))] pointer-coarse:after:content-['']"
