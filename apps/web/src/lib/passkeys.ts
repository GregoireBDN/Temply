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
  passkeySignInControllerSignInApp,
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

/** Face ID, a fingerprint or the device's code. */
async function askPasskey() {
  const { data } = await passkeySignInControllerOptions()
  if (!data) return
  const response = await startAuthentication({
    optionsJSON:
      data.options as unknown as PublicKeyCredentialRequestOptionsJSON,
  })
  return { ...response }
}

export function signInWithPasskey(): Promise<PasskeyResult> {
  return attempt(async () => {
    const response = await askPasskey()
    return response && passkeySignInControllerSignIn({ body: { response } })
  })
}

/**
 * For the mobile app that opened this browser with its `app` secret's hash: the
 * session is for the app, this page only leads back to it.
 */
export function signInAppWithPasskey(app: string): Promise<PasskeyResult> {
  return attempt(async () => {
    const response = await askPasskey()
    if (!response) return
    const answer = await passkeySignInControllerSignInApp({
      body: { response, app },
    })
    if (answer.data) window.location.assign(answer.data.url)
    return answer
  })
}
