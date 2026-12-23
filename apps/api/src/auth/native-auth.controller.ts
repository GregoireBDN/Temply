import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common'
import {
  ApiBody,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import { AuthService } from '#/auth/auth.service'
import {
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  SessionTokensDto,
} from '#/auth/dto/auth.dto'
import { NativeClientGuard } from '#/auth/guards/native-client.guard'
import { THROTTLE_LIMITS, THROTTLE_TTL } from '#/throttle.config'

/**
 * Sign-in for the mobile app: same accounts, same rules and same sessions as
 * the web app, with the tokens in the body instead of cookies. The app keeps
 * them in the phone's keychain and sends `Authorization: Bearer`.
 */
@ApiTags('Native auth')
@UseGuards(NativeClientGuard)
@Controller('auth/native')
export class NativeAuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.register } })
  @ApiCreatedResponse({ type: SessionTokensDto })
  @ApiBody({ type: RegisterDto })
  register(@Body() dto: RegisterDto): Promise<SessionTokensDto> {
    return this.authService.register(dto)
  }

  @Post('login')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.login } })
  @HttpCode(200)
  @ApiOkResponse({ type: SessionTokensDto })
  @ApiBody({ type: LoginDto })
  login(@Body() dto: LoginDto): Promise<SessionTokensDto> {
    return this.authService.login(dto)
  }

  @Post('refresh')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.refresh } })
  @HttpCode(200)
  @ApiOkResponse({ type: SessionTokensDto })
  @ApiBody({ type: RefreshTokenDto })
  refresh(@Body() dto: RefreshTokenDto): Promise<SessionTokensDto> {
    return this.authService.rotateRefreshToken(dto.refreshToken)
  }

  @Post('logout')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiBody({ type: RefreshTokenDto })
  async logout(@Body() dto: RefreshTokenDto): Promise<void> {
    await this.authService.revokeSession(dto.refreshToken)
  }
}
