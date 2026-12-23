import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { createHash, randomBytes } from 'node:crypto'
import { env } from '#/config/env'
import { IdTokenError, IdTokenVerifier } from './id-token'
import type { Expected, Identity } from './id-token'
import {
  OAUTH_FETCH,
  OAUTH_FETCH_TIMEOUT_MS,
  OAUTH_PROVIDERS,
} from './providers'
import type {
  OAuthFetch,
  OAuthProvider,
  OAuthProviders,
  ProviderId,
  WebClient,
} from './providers'

/** How long the trip to the provider may take. */
export const OAUTH_FLOW_TTL_SECONDS = 10 * 60

/** What the browser keeps, signed, while it is at the provider. */
interface Flow {
  provider: ProviderId
  state: string
  nonce: string
  verifier: string
  /** The mobile app that opened this browser (`handoff/`), if any. */
  app?: string
}

/** A provider set up for the browser. */
interface Client {
  provider: OAuthProvider
  web: WebClient
}

export interface Callback {
  code?: string
  state?: string
  error?: string
}

/** Why a sign-in stopped; it goes to the sign-in page, so it names no account. */
export type OAuthFailure =
  | 'cancelled'
  | 'failed'
  | 'email_unverified'
  /** The email has an account, and this sign-in does not prove whose it is. */
  | 'email_taken'

export class OAuthError extends Error {
  constructor(readonly failure: OAuthFailure) {
    super(failure)
  }
}

const FLOW_SECRET = `${env.JWT_SECRET}:oauth_flow`

/** What a person who gave up at the provider comes back with. */
const CANCELLED = new Set(['access_denied', 'user_cancelled_authorize'])

const randomToken = () => randomBytes(32).toString('base64url')
const sha256 = (value: string) => createHash('sha256').update(value)

/**
 * Sign-in with Google or Apple, written on OpenID Connect directly. The
 * provider only proves who is there: `IdentitiesService` finds the account.
 */
@Injectable()
export class OAuthService {
  private readonly logger = new Logger(OAuthService.name)
  private readonly verifier: IdTokenVerifier

  constructor(
    @Inject(JwtService) private readonly jwt: JwtService,
    @Inject(OAUTH_PROVIDERS) private readonly providers: OAuthProviders,
    @Inject(OAUTH_FETCH) private readonly fetchFn: OAuthFetch,
  ) {
    this.verifier = new IdTokenVerifier(fetchFn)
  }

  /** The providers set up on this server: the apps show only their buttons. */
  enabled(): { web: ProviderId[]; native: ProviderId[] } {
    const all = Object.values(this.providers)
    return {
      web: all.filter((p) => p.web).map((p) => p.id),
      native: all.filter((p) => p.nativeClientIds.length).map((p) => p.id),
    }
  }

  /** The provider's page, and the signed cookie that lets this browser return. */
  start(id: ProviderId, app?: string): { url: string; flow: string } {
    const { provider, web } = this.webClient(id)
    const flow: Flow = {
      provider: id,
      state: randomToken(),
      nonce: randomToken(),
      verifier: randomToken(),
      app,
    }
    const url = new URL(provider.authorizationEndpoint)
    url.search = new URLSearchParams({
      ...provider.parameters,
      client_id: web.clientId,
      redirect_uri: web.redirectUri,
      response_type: 'code',
      state: flow.state,
      nonce: flow.nonce,
      ...(provider.pkce && {
        code_challenge: sha256(flow.verifier).digest('base64url'),
        code_challenge_method: 'S256',
      }),
    }).toString()
    return {
      url: url.toString(),
      flow: this.jwt.sign(flow, {
        secret: FLOW_SECRET,
        expiresIn: OAUTH_FLOW_TTL_SECONDS,
      }),
    }
  }

  /** The mobile app waiting behind this browser, if any. */
  appOf(flowCookie: string | undefined): string | undefined {
    return this.readFlow(flowCookie)?.app
  }

  /** Back from the provider: who signed in, or an `OAuthError`. */
  async finish(
    id: ProviderId,
    callback: Callback,
    flowCookie: string | undefined,
  ): Promise<Identity> {
    const client = this.webClient(id)
    const flow = this.readFlow(flowCookie)
    if (flow?.provider !== id || callback.state !== flow.state)
      throw this.refused('state')
    if (callback.error && CANCELLED.has(callback.error))
      throw new OAuthError('cancelled')
    if (!callback.code) throw this.refused('no code')

    const token = await this.exchange(client, callback.code, flow)
    return this.check(token, {
      provider: client.provider,
      clientIds: [client.web.clientId],
      nonce: flow.nonce,
    })
  }

  /**
   * A mobile app signed in with the system's own sheet. The provider was given
   * the hash of the nonce, so a stolen token is worth nothing without it.
   */
  identify(id: ProviderId, idToken: string, nonce: string): Promise<Identity> {
    const provider = this.providers[id]
    return this.check(idToken, {
      provider,
      clientIds: provider.nativeClientIds,
      nonce: sha256(nonce).digest('hex'),
    })
  }

  private webClient(id: ProviderId): Client {
    const provider = this.providers[id]
    if (!provider.web) throw new NotFoundException()
    return { provider, web: provider.web }
  }

  private readFlow(cookie: string | undefined): Flow | null {
    if (!cookie) return null
    try {
      return this.jwt.verify<Flow>(cookie, { secret: FLOW_SECRET })
    } catch {
      return null
    }
  }

  private async exchange(
    { provider, web }: Client,
    code: string,
    flow: Flow,
  ): Promise<string> {
    try {
      const response = await this.fetchFn(provider.tokenEndpoint, {
        method: 'POST',
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: web.redirectUri,
          client_id: web.clientId,
          client_secret: web.clientSecret(),
          ...(provider.pkce && { code_verifier: flow.verifier }),
        }),
        signal: AbortSignal.timeout(OAUTH_FETCH_TIMEOUT_MS),
      })
      const body = (await response.json()) as { id_token?: unknown }
      if (response.ok && typeof body.id_token === 'string') return body.id_token
    } catch {
      // The provider is down, or its credentials are wrong: same answer.
    }
    throw this.refused('exchange')
  }

  private async check(token: string, expected: Expected): Promise<Identity> {
    try {
      return await this.verifier.verify(token, expected)
    } catch (error) {
      throw this.refused(error instanceof IdTokenError ? error.reason : 'keys')
    }
  }

  /** The reason goes to the log (never a code or a token), not to the person. */
  private refused(reason: string): OAuthError {
    this.logger.warn(`Sign-in refused: ${reason}`)
    return new OAuthError('failed')
  }
}
