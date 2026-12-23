import {
  AppleAuthenticationScope,
  isAvailableAsync,
  signInAsync,
} from 'expo-apple-authentication'
import {
  CryptoDigestAlgorithm,
  digestStringAsync,
  randomUUID,
} from 'expo-crypto'
import { nativeProviders } from './api'
import type { signInWithIdentity } from './api'

type Identity = Parameters<typeof signInWithIdentity>[0]

const CANCELLED = 'ERR_REQUEST_CANCELED'

/** On an iPhone or an iPad, and only when the server accepts Apple. */
export async function appleAvailable(): Promise<boolean> {
  if (!(await isAvailableAsync())) return false
  return (await nativeProviders()).includes('apple')
}

/**
 * Opens Apple's sheet; `null` when the person closed it. Apple gets the hash of
 * the nonce, the server gets the nonce: a copied token opens nothing alone.
 */
export async function askApple(): Promise<Identity | null> {
  const nonce = randomUUID()
  try {
    const { identityToken, fullName } = await signInAsync({
      requestedScopes: [
        AppleAuthenticationScope.FULL_NAME,
        AppleAuthenticationScope.EMAIL,
      ],
      nonce: await digestStringAsync(CryptoDigestAlgorithm.SHA256, nonce),
    })
    if (!identityToken) throw new Error('Apple gave no identity token')
    const name = [fullName?.givenName, fullName?.familyName]
      .filter(Boolean)
      .join(' ')
    return {
      provider: 'apple',
      idToken: identityToken,
      nonce,
      ...(name && { name }),
    }
  } catch (error) {
    if ((error as { code?: string }).code === CANCELLED) return null
    throw error
  }
}
