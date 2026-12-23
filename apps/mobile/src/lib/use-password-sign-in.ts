import type { LoginDto } from '@temply/api-client'
import { useRouter } from 'expo-router'
import type { SignInResult } from './api'
import { useSession } from './session'

/** Signs in with the password, and goes to the code screen when one is needed. */
export function usePasswordSignIn() {
  const { signIn } = useSession()
  const router = useRouter()
  return async (body: LoginDto): Promise<SignInResult> => {
    const result = await signIn(body)
    if (!('challenge' in result)) return result
    const { challenge } = result
    router.push({ pathname: '/second-step', params: { challenge } })
    return { ok: true }
  }
}
