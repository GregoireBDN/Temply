import {
  CloudOffIcon,
  SearchXIcon,
  ServerCrashIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from 'lucide-react'
import * as React from 'react'

import { EmptyState, type EmptyStateProps } from './empty-state'

type ErrorKind = 'not-found' | 'offline' | 'server' | 'unexpected'

const KINDS: Record<
  ErrorKind,
  { icon: LucideIcon; title: string; tone: EmptyStateProps['tone'] }
> = {
  'not-found': {
    icon: SearchXIcon,
    title: 'Page introuvable',
    tone: 'primary',
  },
  offline: { icon: CloudOffIcon, title: 'Hors ligne', tone: 'muted' },
  server: {
    icon: ServerCrashIcon,
    title: 'Le serveur ne répond pas',
    tone: 'destructive',
  },
  unexpected: {
    icon: TriangleAlertIcon,
    title: 'Une erreur est survenue',
    tone: 'destructive',
  },
}

type ErrorStateProps = Omit<EmptyStateProps, 'icon' | 'title' | 'tone'> & {
  kind?: ErrorKind
  /** Replaces the words of `kind`. Never the raw message of the error. */
  title?: React.ReactNode
}

/** What replaces a screen or a card that could not be shown, and a way out. */
function ErrorState({ kind = 'unexpected', title, ...props }: ErrorStateProps) {
  const { icon: Icon, title: words, tone } = KINDS[kind]
  return (
    <EmptyState
      role="alert"
      data-kind={kind}
      icon={<Icon />}
      tone={tone}
      title={title ?? words}
      {...props}
    />
  )
}

export { ErrorState, type ErrorKind, type ErrorStateProps }
