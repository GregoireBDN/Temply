import { router } from 'expo-router'

let asking: Promise<boolean> | null = null
let answer: (confirmed: boolean) => void = () => undefined

/** « Is it still you? »: false when the person gives up. */
export function checkIdentity(): Promise<boolean> {
  asking ??= new Promise<boolean>((resolve) => {
    answer = resolve
    router.push('/identity')
  }).finally(() => {
    asking = null
  })
  return asking
}

/** The sheet's answer (`app/identity.tsx`); only the first one counts. */
export function answerIdentity(confirmed: boolean): void {
  answer(confirmed)
}
