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
import { Device } from '#/auth/decorators/device.decorator'
import { HandoffDto } from '#/auth/handoff/handoffs.dto'
import { HandoffsService } from '#/auth/handoff/handoffs.service'
import { SecondStepDto } from '#/auth/second-factor/second-factor.dto'
import { SessionsService } from '#/auth/sessions.service'
import {
  LoginDto,
  NativeLoginResultDto,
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
  constructor(
    private readonly authService: AuthService,
    private readonly sessions: SessionsService,
    private readonly handoffs: HandoffsService,
  ) {}

  @Post('register')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.register } })
  @ApiCreatedResponse({ type: SessionTokensDto })
  @ApiBody({ type: RegisterDto })
  register(
    @Body() dto: RegisterDto,
    @Device() device: string | null,
  ): Promise<SessionTokensDto> {
    return this.authService.register(dto, device)
  }

  @Post('login')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.login } })
  @HttpCode(200)
  @ApiOkResponse({ type: NativeLoginResultDto })
  @ApiBody({ type: LoginDto })
  login(
    @Body() dto: LoginDto,
    @Device() device: string | null,
  ): Promise<NativeLoginResultDto> {
    return this.authService.login(dto, device)
  }

  @Post('second-step')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.login } })
  @HttpCode(200)
  @ApiOkResponse({ type: SessionTokensDto })
  @ApiBody({ type: SecondStepDto })
  secondStep(
    @Body() dto: SecondStepDto,
    @Device() device: string | null,
  ): Promise<SessionTokensDto> {
    return this.authService.secondStep(dto, device)
  }

  /** After a sign-in in the phone's browser. */
  @Post('handoff')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.login } })
  @HttpCode(200)
  @ApiOkResponse({ type: SessionTokensDto })
  @ApiBody({ type: HandoffDto })
  async handoff(
    @Body() { code, verifier }: HandoffDto,
    @Device() device: string | null,
  ): Promise<SessionTokensDto> {
    const userId = await this.handoffs.redeem(code, verifier)
    return this.sessions.start(userId, device)
  }

  @Post('refresh')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.refresh } })
  @HttpCode(200)
  @ApiOkResponse({ type: SessionTokensDto })
  @ApiBody({ type: RefreshTokenDto })
  refresh(@Body() dto: RefreshTokenDto): Promise<SessionTokensDto> {
    return this.sessions.rotate(dto.refreshToken)
  }

  @Post('logout')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiBody({ type: RefreshTokenDto })
  async logout(@Body() dto: RefreshTokenDto): Promise<void> {
    await this.sessions.endByToken(dto.refreshToken)
  }
}
