import { createPrivateKey, sign } from 'node:crypto'
import type { Env } from '#/config/env'

export const PROVIDER_IDS = ['google', 'apple'] as const
export type ProviderId = (typeof PROVIDER_IDS)[number]

/** What the browser flow needs; absent when the provider is not set up. */
export interface WebClient {
  clientId: string
  redirectUri: string
  /** Apple's secret is a short-lived signature, so it is made on each call. */
  clientSecret: () => string
}

export interface OAuthProvider {
  id: ProviderId
  authorizationEndpoint: string
  tokenEndpoint: string
  jwksUri: string
  issuers: readonly string[]
  /** Ties the code to this browser; Apple does not document it. */
  pkce: boolean
  /** Added to the authorization URL. */
  parameters: Readonly<Record<string, string>>
  web?: WebClient
  /** Client ids of the mobile apps whose identity tokens are accepted. */
  nativeClientIds: readonly string[]
}

export type OAuthProviders = Record<ProviderId, OAuthProvider>

/** Injection token: the providers, set up or not. */
export const OAUTH_PROVIDERS = Symbol('OAUTH_PROVIDERS')
/** Injection token: the `fetch` the provider calls go through (specs swap it). */
export const OAUTH_FETCH = Symbol('OAUTH_FETCH')
export type OAuthFetch = typeof fetch

/** A provider's token or keys request gets this long. */
export const OAUTH_FETCH_TIMEOUT_MS = 10_000

const APPLE_ISSUER = 'https://appleid.apple.com'
const APPLE_SECRET_TTL_SECONDS = 5 * 60
/** Expo Go signs in to Apple under its own name: accepted in development only. */
const EXPO_GO_BUNDLE_ID = 'host.exp.Exponent'

type OAuthEnv = Pick<
  Env,
  | 'isProduction'
  | 'APP_URL'
  | 'GOOGLE_CLIENT_ID'
  | 'GOOGLE_CLIENT_SECRET'
  | 'GOOGLE_NATIVE_CLIENT_IDS'
  | 'APPLE_CLIENT_ID'
  | 'APPLE_TEAM_ID'
  | 'APPLE_KEY_ID'
  | 'APPLE_PRIVATE_KEY'
  | 'APPLE_NATIVE_CLIENT_IDS'
>

/** On the web address, which forwards `/api`: to declare at Google and Apple. */
function redirectUri(id: ProviderId, env: OAuthEnv): string {
  return new URL(`/api/auth/${id}/callback`, env.APP_URL).toString()
}

function encode(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

/** The JWT Apple takes as a client secret, signed with the team's key. */
function appleClientSecret(
  env: Pick<
    OAuthEnv,
    'APPLE_CLIENT_ID' | 'APPLE_TEAM_ID' | 'APPLE_KEY_ID' | 'APPLE_PRIVATE_KEY'
  >,
  now = Date.now(),
): string {
  const issuedAt = Math.floor(now / 1000)
  const content = [
    encode({ alg: 'ES256', kid: env.APPLE_KEY_ID }),
    encode({
      iss: env.APPLE_TEAM_ID,
      iat: issuedAt,
      exp: issuedAt + APPLE_SECRET_TTL_SECONDS,
      aud: APPLE_ISSUER,
      sub: env.APPLE_CLIENT_ID,
    }),
  ].join('.')
  // An `.env` file often holds the key on one line, with `\n` written out.
  const key = createPrivateKey(env.APPLE_PRIVATE_KEY.replaceAll('\\n', '\n'))
  const signature = sign('sha256', Buffer.from(content), {
    key,
    dsaEncoding: 'ieee-p1363',
  })
  return `${content}.${signature.toString('base64url')}`
}

function googleProvider(env: OAuthEnv): OAuthProvider {
  const ready = env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
  return {
    id: 'google',
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenEndpoint: 'https://oauth2.googleapis.com/token',
    jwksUri: 'https://www.googleapis.com/oauth2/v3/certs',
    issuers: ['https://accounts.google.com', 'accounts.google.com'],
    pkce: true,
    parameters: { scope: 'openid email profile', prompt: 'select_account' },
    ...(ready && {
      web: {
        clientId: env.GOOGLE_CLIENT_ID,
        redirectUri: redirectUri('google', env),
        clientSecret: () => env.GOOGLE_CLIENT_SECRET,
      },
    }),
    nativeClientIds: env.GOOGLE_NATIVE_CLIENT_IDS,
  }
}

function appleProvider(env: OAuthEnv): OAuthProvider {
  const ready =
    env.APPLE_CLIENT_ID &&
    env.APPLE_TEAM_ID &&
    env.APPLE_KEY_ID &&
    env.APPLE_PRIVATE_KEY
  return {
    id: 'apple',
    authorizationEndpoint: `${APPLE_ISSUER}/auth/authorize`,
    tokenEndpoint: `${APPLE_ISSUER}/auth/token`,
    jwksUri: `${APPLE_ISSUER}/auth/keys`,
    issuers: [APPLE_ISSUER],
    pkce: false,
    // Apple answers with a form as soon as the name or the email is asked.
    parameters: { scope: 'name email', response_mode: 'form_post' },
    ...(ready && {
      web: {
        clientId: env.APPLE_CLIENT_ID,
        redirectUri: redirectUri('apple', env),
        clientSecret: () => appleClientSecret(env),
      },
    }),
    nativeClientIds: env.isProduction
      ? env.APPLE_NATIVE_CLIENT_IDS
      : [...env.APPLE_NATIVE_CLIENT_IDS, EXPO_GO_BUNDLE_ID],
  }
}

export function oauthProvidersFromEnv(env: OAuthEnv): OAuthProviders {
  return { google: googleProvider(env), apple: appleProvider(env) }
}
