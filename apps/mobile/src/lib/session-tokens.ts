import type { SessionTokensDto } from '@temply/api-client'
import * as SecureStore from 'expo-secure-store'

/**
 * The session, in the phone's keychain (Keystore on Android). It never leaves
 * this phone: not in a backup restored elsewhere, not in a log.
 */
const REFRESH_KEY = 'session.refresh'
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
}

/** Lives 15 minutes: memory is enough. */
let access: string | null = null

export const accessToken = () => access

export const refreshToken = () => SecureStore.getItem(REFRESH_KEY, OPTIONS)

export function save(tokens: SessionTokensDto): void {
  SecureStore.setItem(REFRESH_KEY, tokens.refreshToken, OPTIONS)
  access = tokens.accessToken
}

export function clear(): void {
  access = null
  void SecureStore.deleteItemAsync(REFRESH_KEY, OPTIONS)
}
