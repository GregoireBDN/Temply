import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
} from '@simplewebauthn/browser'
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser'
import {
  passkeySignInControllerOptions,
  passkeySignInControllerSignIn,
  passkeysControllerCreate,
  passkeysControllerOptions,
} from '@temply/api-client'

export type PasskeyResult = 'done' | 'cancelled' | 'failed'

/** False on an old browser, and on a page served without HTTPS. */
export const passkeysSupported = browserSupportsWebAuthn

/** Closing the sheet, or letting it time out, is not a failure. */
const CANCELLED = new Set(['NotAllowedError', 'AbortError'])

async function attempt(
  ceremony: () => Promise<{ response?: Response } | undefined>,
): Promise<PasskeyResult> {
  try {
    const answer = await ceremony()
    return answer?.response?.ok ? 'done' : 'failed'
  } catch (error) {
    return CANCELLED.has((error as Error).name) ? 'cancelled' : 'failed'
  }
}

/** Asks the phone or the computer to make a passkey, and saves it. */
export function createPasskey(): Promise<PasskeyResult> {
  return attempt(async () => {
    const { data } = await passkeysControllerOptions()
    if (!data) return
    const response = await startRegistration({
      optionsJSON:
        data.options as unknown as PublicKeyCredentialCreationOptionsJSON,
    })
    return passkeysControllerCreate({ body: { response: { ...response } } })
  })
}

/** Signs in with a passkey: Face ID, a fingerprint or the device's code. */
export function signInWithPasskey(): Promise<PasskeyResult> {
  return attempt(async () => {
    const { data } = await passkeySignInControllerOptions()
    if (!data) return
    const response = await startAuthentication({
      optionsJSON:
        data.options as unknown as PublicKeyCredentialRequestOptionsJSON,
    })
    return passkeySignInControllerSignIn({
      body: { response: { ...response } },
    })
  })
}
