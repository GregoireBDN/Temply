import {
  Body,
  ConflictException,
  Controller,
  HttpCode,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBody,
  ApiConflictResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import { AUTH_ERRORS } from '#/auth/auth.constants'
import { Device } from '#/auth/decorators/device.decorator'
import { SessionTokensDto } from '#/auth/dto/auth.dto'
import { SessionsService } from '#/auth/sessions.service'
import { NativeClientGuard } from '#/auth/guards/native-client.guard'
import { THROTTLE_LIMITS, THROTTLE_TTL } from '#/throttle.config'
import { IdentitiesService } from './identities.service'
import { NativeIdentityDto } from './oauth.dto'
import { OAuthError, OAuthService } from './oauth.service'

/** Sign-in with the phone's own Apple or Google sheet, for the mobile app. */
@ApiTags('Native auth')
@UseGuards(NativeClientGuard)
@Controller('auth/native')
export class NativeOAuthController {
  constructor(
    private readonly oauth: OAuthService,
    private readonly identities: IdentitiesService,
    private readonly sessions: SessionsService,
  ) {}

  @Post('identity')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.login } })
  @HttpCode(200)
  @ApiBody({ type: NativeIdentityDto })
  @ApiOkResponse({ type: SessionTokensDto })
  @ApiUnauthorizedResponse()
  @ApiConflictResponse()
  async signIn(
    @Body() dto: NativeIdentityDto,
    @Device() device: string | null,
  ): Promise<SessionTokensDto> {
    try {
      const { provider, idToken, nonce, name } = dto
      const identity = await this.oauth.identify(provider, idToken, nonce)
      const userId = await this.identities.signIn(identity, name)
      return await this.sessions.start(userId, device)
    } catch (error) {
      if (!(error instanceof OAuthError)) throw error
      if (error.failure === 'email_taken')
        throw new ConflictException(AUTH_ERRORS.EMAIL_IN_USE)
      throw new UnauthorizedException()
    }
  }
}
