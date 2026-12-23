import type { HandoffDto } from '@temply/api-client'
import Constants from 'expo-constants'
import {
  CryptoDigestAlgorithm,
  CryptoEncoding,
  digestStringAsync,
  randomUUID,
} from 'expo-crypto'
import { openAuthSessionAsync } from 'expo-web-browser'
import { browserPage } from './api'
import type { BrowserWay } from './api'

/** The page the browser comes back to; `APP_LINK` on the server. */
const BACK = `${String(Constants.expoConfig?.scheme)}://signed-in`

const FAILED = 'Connexion impossible. Réessayez.'
const REFUSALS: Record<string, string> = {
  email_taken: 'Vous avez déjà un compte. Entrez votre mot de passe.',
  email_unverified: 'Confirmez d’abord votre email chez Google ou Apple.',
}

const toBase64Url = (text: string) =>
  text.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/**
 * Signs in through the phone's own browser, for what only a web page can do:
 * Google, and the passkeys of the site. `null` when the person closed it. The
 * link that comes back can be read by another app, so it carries a code worth
 * nothing without the `verifier`, which never leaves this app before.
 */
export async function askBrowser(
  way: BrowserWay,
): Promise<HandoffDto | { refusal: string } | null> {
  const verifier = `${randomUUID()}${randomUUID()}`
  const digest = await digestStringAsync(
    CryptoDigestAlgorithm.SHA256,
    verifier,
    { encoding: CryptoEncoding.BASE64 },
  )
  const result = await openAuthSessionAsync(
    browserPage(way, toBase64Url(digest)),
    BACK,
    // Google proposes the accounts already open; a passkey needs nothing.
    { preferEphemeralSession: way === 'passkey' },
  )
  if (result.type !== 'success') return null
  const answer = new URL(result.url).searchParams
  const code = answer.get('code')
  const error = answer.get('error') ?? ''
  if (error === 'cancelled') return null
  if (!code) return { refusal: REFUSALS[error] ?? FAILED }
  return { code, verifier }
}
