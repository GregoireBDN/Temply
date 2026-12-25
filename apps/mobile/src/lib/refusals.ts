import { Alert } from 'react-native'

const FORBIDDEN = 403

interface Answer {
  response?: Response
}

/**
 * True when it worked. Otherwise says so over the screen, wherever it was
 * scrolled, except to who closed « Est-ce bien vous ? »: they know.
 */
export function succeeded({ response }: Answer, refusal: string): boolean {
  if (response?.ok) return true
  if (response?.status !== FORBIDDEN) Alert.alert(refusal)
  return false
}

/** Asks before what cannot be undone. */
export function confirmThen(
  question: { title: string; message?: string; action: string },
  act: () => Promise<unknown>,
): void {
  Alert.alert(question.title, question.message, [
    { text: 'Annuler', style: 'cancel' },
    {
      text: question.action,
      style: 'destructive',
      onPress: () => void act(),
    },
  ])
}
