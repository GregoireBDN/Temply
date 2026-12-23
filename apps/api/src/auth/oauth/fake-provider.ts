import { generateKeyPairSync, sign } from 'node:crypto'
import type { OAuthFetch, OAuthProviders } from './providers'
import { oauthProvidersFromEnv } from './providers'

/** Stands for Google and Apple in the specs: their keys, their tokens, their answers. */

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
})
const appleKey = generateKeyPairSync('ec', { namedCurve: 'P-256' })
export const ACCOUNT_KEY = appleKey.publicKey

const KID = 'test-key'

export const providers: OAuthProviders = oauthProvidersFromEnv({
  isProduction: true,
  GOOGLE_CLIENT_ID: 'google-web',
  GOOGLE_CLIENT_SECRET: 'google-secret',
  GOOGLE_REDIRECT_URI: 'http://localhost:4000/api/auth/google/callback',
  GOOGLE_NATIVE_CLIENT_IDS: ['google-ios'],
  APPLE_CLIENT_ID: 'apple-web',
  APPLE_TEAM_ID: 'TEAM',
  APPLE_KEY_ID: 'KEY',
  // On one line, as an `.env` file holds it.
  APPLE_PRIVATE_KEY: appleKey.privateKey
    .export({ type: 'pkcs8', format: 'pem' })
    .toString()
    .replaceAll('\n', '\\n'),
  APPLE_REDIRECT_URI: 'https://app.test/api/auth/apple/callback',
  APPLE_NATIVE_CLIENT_IDS: ['com.example.app'],
})

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url')

/** A token signed by the fake provider; `claims` replaces what a test changes. */
export function idToken(
  claims: Record<string, unknown>,
  header: Record<string, unknown> = {},
): string {
  const now = Math.floor(Date.now() / 1000)
  const content = [
    encode({ alg: 'RS256', kid: KID, ...header }),
    encode({ iat: now, exp: now + 300, ...claims }),
  ].join('.')
  const signature = sign('RSA-SHA256', Buffer.from(content), privateKey)
  return `${content}.${signature.toString('base64url')}`
}

export class FakeProvider {
  /** What the token endpoint answers next; `null` refuses the code. */
  token: string | null = null
  /** The form sent with the last code. */
  exchanged: URLSearchParams | undefined

  readonly fetch: OAuthFetch = (
    input: string | URL | Request,
    init?: RequestInit,
  ): Promise<Response> => {
    const url = input instanceof Request ? input.url : input.toString()
    if (url.endsWith('/token')) {
      this.exchanged = init?.body as URLSearchParams
      return Promise.resolve(
        this.token
          ? Response.json({ id_token: this.token })
          : Response.json({ error: 'invalid_grant' }, { status: 400 }),
      )
    }
    const key = { ...publicKey.export({ format: 'jwk' }), kid: KID, use: 'sig' }
    return Promise.resolve(Response.json({ keys: [key] }))
  }
}
