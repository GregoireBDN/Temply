import { Controller, Get, Post, Query, Req, Res } from '@nestjs/common'
import { ApiExcludeEndpoint, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { Device } from '#/auth/decorators/device.decorator'
import { APP_LINK, HandoffsService } from '#/auth/handoff/handoffs.service'
import { SessionsService } from '#/auth/sessions.service'
import { setSessionCookies } from '#/auth/session-cookies'
import { env } from '#/config/env'
import { THROTTLE_LIMITS, THROTTLE_TTL } from '#/throttle.config'
import { IdentitiesService } from './identities.service'
import { OAuthProvidersDto, OAuthStartDto } from './oauth.dto'
import {
  OAUTH_FLOW_TTL_SECONDS,
  OAuthError,
  OAuthService,
} from './oauth.service'
import type { Callback } from './oauth.service'
import type { ProviderId } from './providers'

const FLOW_COOKIE = 'oauth_flow'

/**
 * Apple comes back with a form posted from its own site, and a browser leaves
 * `Lax` cookies out of such a request: its cookie has to be `None`, which
 * browsers accept only with `Secure`. Google comes back with a link.
 */
function flowCookie(id: ProviderId) {
  const crossSite = id === 'apple'
  return {
    httpOnly: true,
    path: `/api/auth/${id}/callback`,
    sameSite: crossSite ? 'none' : 'lax',
    secure: crossSite || env.isProduction,
  } as const
}

/** Apple's form: the answer, and the name on the very first sign-in. */
type AppleForm = Callback & { user?: string }

function appleName(user: string | undefined): string | undefined {
  try {
    const { name } = JSON.parse(user ?? '{}') as {
      name?: { firstName?: string; lastName?: string }
    }
    const parts = [name?.firstName, name?.lastName].filter(Boolean)
    return parts.join(' ') || undefined
  } catch {
    return undefined
  }
}

/** What came back from the provider, besides its answer. */
interface Trip {
  id: ProviderId
  flow: string | undefined
  device: string | null
}

/**
 * Sign-in with Google or Apple in a browser: the web app's, or the one the
 * mobile app opens for it (`?app=`, see `handoff/`).
 */
@ApiTags('OAuth')
@Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.login } })
@Controller('auth')
export class OAuthController {
  constructor(
    private readonly oauth: OAuthService,
    private readonly identities: IdentitiesService,
    private readonly sessions: SessionsService,
    private readonly handoffs: HandoffsService,
  ) {}

  @Get('providers')
  @ApiOkResponse({ type: OAuthProvidersDto })
  providers(): OAuthProvidersDto {
    return {
      ...this.oauth.enabled(),
      passkey: env.APP_URL.startsWith('https:'),
    }
  }

  @Get('google')
  @ApiExcludeEndpoint()
  google(@Query() { app }: OAuthStartDto, @Res() reply: FastifyReply): void {
    this.leave('google', reply, app)
  }

  @Get('google/callback')
  @ApiExcludeEndpoint()
  async googleCallback(
    @Req() request: FastifyRequest,
    @Device() device: string | null,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const answer = request.query as Callback
    const flow = request.cookies[FLOW_COOKIE]
    await this.comeBack({ id: 'google', flow, device }, reply, async () =>
      this.identities.signIn(await this.oauth.finish('google', answer, flow)),
    )
  }

  @Get('apple')
  @ApiExcludeEndpoint()
  apple(@Query() { app }: OAuthStartDto, @Res() reply: FastifyReply): void {
    this.leave('apple', reply, app)
  }

  @Post('apple/callback')
  @ApiExcludeEndpoint()
  async appleCallback(
    @Req() request: FastifyRequest,
    @Device() device: string | null,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const form = request.body as AppleForm
    const flow = request.cookies[FLOW_COOKIE]
    await this.comeBack({ id: 'apple', flow, device }, reply, async () =>
      this.identities.signIn(
        await this.oauth.finish('apple', form, flow),
        appleName(form.user),
      ),
    )
  }

  private leave(id: ProviderId, reply: FastifyReply, app?: string): void {
    const { url, flow } = this.oauth.start(id, app)
    void reply
      .header('Cache-Control', 'no-store')
      .cookie(FLOW_COOKIE, flow, {
        ...flowCookie(id),
        maxAge: OAUTH_FLOW_TTL_SECONDS,
      })
      .redirect(url, 302)
  }

  /** A person looks at the answer: a refusal goes to the sign-in page, not to a JSON. */
  private async comeBack(
    { id, flow, device }: Trip,
    reply: FastifyReply,
    signIn: () => Promise<string>,
  ): Promise<void> {
    void reply.clearCookie(FLOW_COOKIE, flowCookie(id))
    const app = this.oauth.appOf(flow)
    try {
      const userId = await signIn()
      if (app) {
        await reply.redirect(await this.handoffs.toApp(userId, app), 302)
        return
      }
      setSessionCookies(reply, await this.sessions.start(userId, device))
    } catch (error) {
      if (!(error instanceof OAuthError)) throw error
      const page = app ? APP_LINK : `${env.APP_URL}/auth`
      await reply.redirect(`${page}?error=${error.failure}`, 302)
      return
    }
    await reply.redirect(`${env.APP_URL}/auth/success`, 302)
  }
}
