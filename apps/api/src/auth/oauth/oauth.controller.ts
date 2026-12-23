import { Controller, Get, Post, Req, Res } from '@nestjs/common'
import { ApiExcludeEndpoint, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { Device } from '#/auth/decorators/device.decorator'
import { setSessionCookies } from '#/auth/session-cookies'
import { env } from '#/config/env'
import { THROTTLE_LIMITS, THROTTLE_TTL } from '#/throttle.config'
import { IdentitiesService } from './identities.service'
import { OAuthProvidersDto } from './oauth.dto'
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

/** Sign-in with Google or Apple in a browser. */
@ApiTags('OAuth')
@Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.login } })
@Controller('auth')
export class OAuthController {
  constructor(
    private readonly oauth: OAuthService,
    private readonly identities: IdentitiesService,
  ) {}

  @Get('providers')
  @ApiOkResponse({ type: OAuthProvidersDto })
  providers(): OAuthProvidersDto {
    return this.oauth.enabled()
  }

  @Get('google')
  @ApiExcludeEndpoint()
  google(@Res() reply: FastifyReply): void {
    this.leave('google', reply)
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
    await this.comeBack('google', reply, async () =>
      this.identities.signIn(
        await this.oauth.finish('google', answer, flow),
        device,
      ),
    )
  }

  @Get('apple')
  @ApiExcludeEndpoint()
  apple(@Res() reply: FastifyReply): void {
    this.leave('apple', reply)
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
    await this.comeBack('apple', reply, async () =>
      this.identities.signIn(
        await this.oauth.finish('apple', form, flow),
        device,
        appleName(form.user),
      ),
    )
  }

  private leave(id: ProviderId, reply: FastifyReply): void {
    const { url, flow } = this.oauth.start(id)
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
    id: ProviderId,
    reply: FastifyReply,
    signIn: () => ReturnType<IdentitiesService['signIn']>,
  ): Promise<void> {
    void reply.clearCookie(FLOW_COOKIE, flowCookie(id))
    try {
      setSessionCookies(reply, await signIn())
    } catch (error) {
      if (!(error instanceof OAuthError)) throw error
      await reply.redirect(`${env.APP_URL}/auth?error=${error.failure}`, 302)
      return
    }
    await reply.redirect(`${env.APP_URL}/auth/success`, 302)
  }
}
