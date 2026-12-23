import { createPublicKey, verify } from 'node:crypto'
import type { JsonWebKey } from 'node:crypto'
import type { OAuthFetch, OAuthProvider } from './providers'
import { OAUTH_FETCH_TIMEOUT_MS } from './providers'

/** What the app keeps of a checked identity token. */
export interface Identity {
  provider: OAuthProvider['id']
  /** The provider's id of the person: never changes, unlike the email. */
  subject: string
  email: string | null
  emailVerified: boolean
  /** The provider runs this mailbox, so whoever signed in owns it today. */
  ownsMailbox: boolean
  name: string | null
}

/** Any reason an identity token is refused; the message never holds the token. */
export class IdTokenError extends Error {
  constructor(readonly reason: string) {
    super(`Identity token refused: ${reason}`)
  }
}

export interface Expected {
  provider: OAuthProvider
  clientIds: readonly string[]
  nonce: string
}

interface Jwk extends JsonWebKey {
  kid?: string
  use?: string
}

type Claims = Record<string, unknown>

/** Clock difference allowed on `exp` and `iat`. */
const LEEWAY_SECONDS = 60
/** How long a provider's keys are kept before they are asked again. */
const KEYS_TTL_MS = 60 * 60 * 1000

function decode(part: string | undefined): Claims {
  try {
    const value: unknown = JSON.parse(
      Buffer.from(part ?? '', 'base64url').toString(),
    )
    if (value && typeof value === 'object') return value as Claims
  } catch {
    // Same answer as for any other shape.
  }
  throw new IdTokenError('malformed')
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

/** Apple writes its booleans as strings in some tokens. */
function isTrue(value: unknown): boolean {
  return value === true || value === 'true'
}

/**
 * Checks an identity token as OpenID Connect Core § 3.1.3.7 asks: RS256
 * signature by one of the provider's keys, issuer, audience, expiry, and the
 * `nonce` of this very sign-in. The keys are kept an hour, and asked again when
 * an unknown one shows up (the provider changed them).
 */
export class IdTokenVerifier {
  private readonly keys = new Map<string, { at: number; keys: Jwk[] }>()

  constructor(private readonly fetchFn: OAuthFetch) {}

  async verify(
    token: string,
    expected: Expected,
    now = Date.now(),
  ): Promise<Identity> {
    const { provider } = expected
    const [headerPart, claimsPart, signature] = token.split('.')
    const header = decode(headerPart)
    const claims = decode(claimsPart)
    if (header['alg'] !== 'RS256') throw new IdTokenError('algorithm')

    const key = await this.keyFor(provider, text(header['kid']), now)
    const signed = verify(
      'RSA-SHA256',
      Buffer.from(`${headerPart}.${claimsPart}`),
      createPublicKey({ key, format: 'jwk' }),
      Buffer.from(signature ?? '', 'base64url'),
    )
    if (!signed) throw new IdTokenError('signature')

    checkClaims(claims, expected, now)
    return identityOf(claims, provider)
  }

  private async keyFor(
    provider: OAuthProvider,
    kid: string | null,
    now: number,
  ): Promise<Jwk> {
    const find = (keys: Jwk[]) => keys.find((key) => key.kid === kid)
    const cached = this.keys.get(provider.jwksUri)
    const known =
      cached && now - cached.at < KEYS_TTL_MS ? find(cached.keys) : undefined
    const key = known ?? find(await this.fetchKeys(provider, now))
    if (!key) throw new IdTokenError('unknown key')
    return key
  }

  private async fetchKeys(provider: OAuthProvider, now: number) {
    const response = await this.fetchFn(provider.jwksUri, {
      signal: AbortSignal.timeout(OAUTH_FETCH_TIMEOUT_MS),
    })
    if (!response.ok) throw new IdTokenError('keys unavailable')
    const body = (await response.json()) as { keys?: Jwk[] }
    const keys = (body.keys ?? []).filter(
      (key) => key.kty === 'RSA' && (key.use ?? 'sig') === 'sig',
    )
    this.keys.set(provider.jwksUri, { at: now, keys })
    return keys
  }
}

function checkClaims(claims: Claims, expected: Expected, now: number): void {
  const seconds = now / 1000
  const { iss, aud, exp, iat, nonce } = claims
  if (typeof iss !== 'string' || !expected.provider.issuers.includes(iss))
    throw new IdTokenError('issuer')
  // A single audience: a list would mean the token is also for someone else.
  if (typeof aud !== 'string' || !expected.clientIds.includes(aud))
    throw new IdTokenError('audience')
  if (typeof exp !== 'number' || exp + LEEWAY_SECONDS < seconds)
    throw new IdTokenError('expired')
  if (typeof iat === 'number' && iat - LEEWAY_SECONDS > seconds)
    throw new IdTokenError('issued in the future')
  if (nonce !== expected.nonce) throw new IdTokenError('nonce')
  if (!text(claims['sub'])) throw new IdTokenError('subject')
}

function identityOf(claims: Claims, provider: OAuthProvider): Identity {
  const email = text(claims['email'])
  const emailVerified = isTrue(claims['email_verified'])
  // Google also verifies addresses it does not run, once, long ago maybe.
  // `hd` names a Workspace domain, which Google does run.
  const runsMailbox =
    provider.id === 'apple' ||
    Boolean(email?.toLowerCase().endsWith('@gmail.com') || text(claims['hd']))
  return {
    provider: provider.id,
    subject: text(claims['sub']) ?? '',
    email,
    emailVerified,
    ownsMailbox: emailVerified && runsMailbox,
    name: text(claims['name']),
  }
}
