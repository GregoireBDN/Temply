import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBody,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { THROTTLE_LIMITS, THROTTLE_TTL } from '#/throttle.config'
import { AccountEmailsService } from '#/auth/account-emails.service'
import { AuthService } from '#/auth/auth.service'
import { Device } from '#/auth/decorators/device.decorator'
import { SessionsService } from '#/auth/sessions.service'
import {
  ForgotPasswordDto,
  LoginDto,
  LoginResultDto,
  RegisterDto,
  ResetPasswordCodeDto,
  ResetPasswordDto,
  VerifyEmailCodeDto,
  VerifyEmailDto,
} from '#/auth/dto/auth.dto'
import { CurrentUser } from '#/auth/decorators/current-user.decorator'
import { JwtGuard } from '#/auth/guards/jwt.guard'
import {
  REFRESH_COOKIE,
  clearSessionCookies,
  setSessionCookies,
} from '#/auth/session-cookies'
import { SecondStepDto } from '#/auth/second-factor/second-factor.dto'
import { UserDto } from '#/user/user.dto'
import { WithoutOwnerScope } from '#/database/owner-scope.interceptor'

@ApiTags('Auth')
@WithoutOwnerScope()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly accountEmails: AccountEmailsService,
    private readonly sessions: SessionsService,
  ) {}

  @Get('me')
  @UseGuards(JwtGuard)
  @ApiCookieAuth('token')
  @ApiOkResponse({ type: UserDto })
  me(@Req() req: FastifyRequest) {
    const { sub } = (req as FastifyRequest & { user: { sub: string } }).user
    return this.authService.getUser(sub)
  }

  @Post('register')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.register } })
  @ApiBody({ type: RegisterDto })
  @ApiCreatedResponse({ schema: { example: { success: true } } })
  async register(
    @Body() dto: RegisterDto,
    @Device() device: string | null,
    @Res() reply: FastifyReply,
  ) {
    const tokens = await this.authService.register(dto, device)
    setSessionCookies(reply, tokens)
    await reply.status(201).send({ success: true })
  }

  @Post('login')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.login } })
  @HttpCode(200)
  @ApiBody({ type: LoginDto })
  @ApiOkResponse({ type: LoginResultDto })
  async login(
    @Body() dto: LoginDto,
    @Device() device: string | null,
    @Res() reply: FastifyReply,
  ) {
    const signIn = await this.authService.login(dto, device)
    if ('session' in signIn) setSessionCookies(reply, signIn.session)
    const challenge = 'challenge' in signIn ? signIn.challenge : null
    await reply.send({ challenge } satisfies LoginResultDto)
  }

  @Post('second-step')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.login } })
  @HttpCode(200)
  @ApiBody({ type: SecondStepDto })
  @ApiOkResponse({ schema: { example: { success: true } } })
  async secondStep(
    @Body() dto: SecondStepDto,
    @Device() device: string | null,
    @Res() reply: FastifyReply,
  ) {
    setSessionCookies(reply, await this.authService.secondStep(dto, device))
    await reply.send({ success: true })
  }

  @Post('refresh')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.refresh } })
  @HttpCode(200)
  @ApiOkResponse({ schema: { example: { success: true } } })
  async refresh(@Req() req: FastifyRequest, @Res() reply: FastifyReply) {
    const token = req.cookies?.[REFRESH_COOKIE]
    if (!token) throw new UnauthorizedException()
    const tokens = await this.sessions.rotate(token)
    setSessionCookies(reply, tokens)
    await reply.send({ success: true })
  }

  @Post('logout')
  @ApiOkResponse({ schema: { example: { success: true } } })
  async logout(@Req() req: FastifyRequest, @Res() reply: FastifyReply) {
    await this.sessions.endByToken(req.cookies?.[REFRESH_COOKIE])
    await clearSessionCookies(reply).send({ success: true })
  }

  @Post('forgot-password')
  @Throttle({
    default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.forgotPassword },
  })
  @HttpCode(200)
  @ApiBody({ type: ForgotPasswordDto })
  @ApiOkResponse({ schema: { example: { success: true } } })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.accountEmails.forgotPassword(dto)
    return { success: true }
  }

  @Post('reset-password')
  @Throttle({
    default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.singleUseLink },
  })
  @HttpCode(200)
  @ApiBody({ type: ResetPasswordDto })
  @ApiOkResponse({ schema: { example: { success: true } } })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.accountEmails.resetPassword(dto.token, dto.password)
    return { success: true }
  }

  @Post('reset-password/code')
  @Throttle({
    default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.singleUseLink },
  })
  @HttpCode(200)
  @ApiBody({ type: ResetPasswordCodeDto })
  @ApiOkResponse({ schema: { example: { success: true } } })
  async resetPasswordWithCode(@Body() dto: ResetPasswordCodeDto) {
    await this.accountEmails.resetPasswordWithCode(dto)
    return { success: true }
  }

  @Post('verify-email')
  @Throttle({
    default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.singleUseLink },
  })
  @HttpCode(200)
  @ApiBody({ type: VerifyEmailDto })
  @ApiOkResponse({ schema: { example: { success: true } } })
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    await this.accountEmails.verifyEmail(dto.token)
    return { success: true }
  }

  @Post('verify-email/code')
  @Throttle({
    default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.singleUseLink },
  })
  @HttpCode(200)
  @UseGuards(JwtGuard)
  @ApiCookieAuth('token')
  @ApiBody({ type: VerifyEmailCodeDto })
  @ApiOkResponse({ schema: { example: { success: true } } })
  async verifyEmailWithCode(
    @CurrentUser() user: { sub: string },
    @Body() dto: VerifyEmailCodeDto,
  ) {
    await this.accountEmails.verifyEmailWithCode(user.sub, dto.code)
    return { success: true }
  }

  @Post('resend-verification')
  @Throttle({
    default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.resendVerification },
  })
  @HttpCode(200)
  @UseGuards(JwtGuard)
  @ApiCookieAuth('token')
  @ApiOkResponse({ schema: { example: { success: true } } })
  async resendVerification(@Req() req: FastifyRequest) {
    const { sub } = (req as FastifyRequest & { user: { sub: string } }).user
    await this.accountEmails.resendVerification(sub)
    return { success: true }
  }
}
