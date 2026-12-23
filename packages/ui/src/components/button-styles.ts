export type SemanticVariant =
  'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'

/* ============================================================================
 * VARIANT STYLES
 * Each visual style (solid, outline, ghost, link) has styles for each
 * semantic variant (primary, secondary, success, warning, danger, info)
 * ========================================================================= */

// Solid (filled background)
export const solidStyles: Record<SemanticVariant, string> = {
  primary: [
    'bg-primary text-primary-foreground',
    'hover:bg-primary/90',
    'aria-expanded:bg-primary/90',
  ].join(' '),

  secondary: [
    'bg-secondary text-secondary-foreground',
    'hover:bg-secondary/80',
    'aria-expanded:bg-secondary/80',
  ].join(' '),

  success: [
    'bg-success text-success-foreground',
    'hover:bg-success/90',
    'aria-expanded:bg-success/90',
  ].join(' '),

  warning: [
    'bg-warning text-warning-foreground',
    'hover:bg-warning/90',
    'aria-expanded:bg-warning/90',
  ].join(' '),

  danger: [
    'bg-destructive text-destructive-foreground',
    'hover:bg-destructive/90',
    'aria-expanded:bg-destructive/90',
  ].join(' '),

  info: [
    'bg-info text-info-foreground',
    'hover:bg-info/90',
    'aria-expanded:bg-info/90',
  ].join(' '),
}

// Outline (border with transparent background)
export const outlineStyles: Record<SemanticVariant, string> = {
  primary: [
    'border-primary text-primary bg-background',
    'hover:bg-primary/10',
    'aria-expanded:bg-primary/10',
  ].join(' '),

  secondary: [
    'border-secondary-foreground/40 text-secondary-foreground bg-background',
    'hover:bg-secondary',
    'aria-expanded:bg-secondary',
  ].join(' '),

  success: [
    'border-success/60 text-success-foreground bg-background',
    'hover:bg-success/10',
    'aria-expanded:bg-success/10',
    'dark:border-success/50 dark:text-success',
  ].join(' '),

  warning: [
    'border-warning/60 text-warning-foreground bg-background',
    'hover:bg-warning/10',
    'aria-expanded:bg-warning/10',
    'dark:border-warning/50 dark:text-warning',
  ].join(' '),

  danger: [
    'border-destructive/60 text-destructive bg-background',
    'hover:bg-destructive/10',
    'aria-expanded:bg-destructive/10',
    'dark:border-destructive/50',
  ].join(' '),

  info: [
    'border-info/60 text-info-foreground bg-background',
    'hover:bg-info/10',
    'aria-expanded:bg-info/10',
    'dark:border-info/50 dark:text-info',
  ].join(' '),
}

// Ghost (text only, subtle background on hover)
export const ghostStyles: Record<SemanticVariant, string> = {
  primary: [
    'text-primary',
    'hover:bg-primary/10',
    'aria-expanded:bg-primary/10',
  ].join(' '),

  secondary: [
    'text-muted-foreground',
    'hover:bg-secondary hover:text-foreground',
    'aria-expanded:bg-secondary aria-expanded:text-foreground',
  ].join(' '),

  success: [
    'text-success',
    'hover:bg-success/10',
    'aria-expanded:bg-success/10',
  ].join(' '),

  warning: [
    'text-warning',
    'hover:bg-warning/10',
    'aria-expanded:bg-warning/10',
  ].join(' '),

  danger: [
    'text-destructive',
    'hover:bg-destructive/10',
    'aria-expanded:bg-destructive/10',
  ].join(' '),

  info: ['text-info', 'hover:bg-info/10', 'aria-expanded:bg-info/10'].join(' '),
}

// Link (text with underline on hover)
export const linkStyles: Record<SemanticVariant, string> = {
  primary: 'text-primary underline-offset-4 hover:underline',
  secondary:
    'text-muted-foreground underline-offset-4 hover:underline hover:text-foreground',
  success: 'text-success underline-offset-4 hover:underline',
  warning: 'text-warning underline-offset-4 hover:underline',
  danger: 'text-destructive underline-offset-4 hover:underline',
  info: 'text-info underline-offset-4 hover:underline',
}
