import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBody,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { FastifyReply } from 'fastify'
import { AnalyticsService } from '#/analytics'
import { CurrentUser } from '#/auth/decorators/current-user.decorator'
import { Device } from '#/auth/decorators/device.decorator'
import { ConfirmedGuard } from '#/auth/guards/confirmed.guard'
import { JwtGuard } from '#/auth/guards/jwt.guard'
import type { SessionUser } from '#/auth/guards/jwt.guard'
import { WithoutOwnerScope } from '#/database/owner-scope.interceptor'
import { setSessionCookies } from '#/auth/session-cookies'
import { HandoffsService } from '#/auth/handoff/handoffs.service'
import { SessionsService } from '#/auth/sessions.service'
import { THROTTLE_LIMITS, THROTTLE_TTL } from '#/throttle.config'
import {
  AppLinkDto,
  CreatePasskeyDto,
  PasskeyDto,
  PasskeyForAppDto,
  PasskeyOptionsDto,
  PasskeySignInDto,
} from './passkeys.dto'
import { PasskeysService } from './passkeys.service'

/** The passkeys of the account. */
@ApiTags('Passkeys')
@ApiCookieAuth('token')
@ApiUnauthorizedResponse()
@UseGuards(JwtGuard)
@WithoutOwnerScope()
@Controller('auth/passkeys')
export class PasskeysController {
  constructor(private readonly passkeys: PasskeysService) {}

  @Get()
  @ApiOkResponse({ type: [PasskeyDto] })
  list(@CurrentUser() { sub }: SessionUser): Promise<PasskeyDto[]> {
    return this.passkeys.list(sub)
  }

  @Post('options')
  @HttpCode(200)
  @UseGuards(ConfirmedGuard)
  @ApiOkResponse({ type: PasskeyOptionsDto })
  async options(
    @CurrentUser() { sub }: SessionUser,
  ): Promise<PasskeyOptionsDto> {
    return { options: await this.passkeys.creationOptions(sub) }
  }

  @Post()
  @UseGuards(ConfirmedGuard)
  @ApiBody({ type: CreatePasskeyDto })
  @ApiCreatedResponse({ type: PasskeyDto })
  create(
    @CurrentUser() { sub }: SessionUser,
    @Body() dto: CreatePasskeyDto,
    @Device() device: string | null,
  ): Promise<PasskeyDto> {
    return this.passkeys.create(sub, dto.response, device)
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(ConfirmedGuard)
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'The last way to sign in.' })
  remove(
    @CurrentUser() { sub }: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.passkeys.remove(sub, id)
  }
}

/** Sign-in with a passkey, in a browser. */
@ApiTags('Passkeys')
@Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.passkey } })
@Controller('auth/passkey-sign-in')
export class PasskeySignInController {
  constructor(
    private readonly passkeys: PasskeysService,
    private readonly sessions: SessionsService,
    private readonly analytics: AnalyticsService,
    private readonly handoffs: HandoffsService,
  ) {}

  @Post('options')
  @HttpCode(200)
  @ApiOkResponse({ type: PasskeyOptionsDto })
  async options(): Promise<PasskeyOptionsDto> {
    return { options: await this.passkeys.signInOptions() }
  }

  @Post()
  @HttpCode(200)
  @ApiBody({ type: PasskeySignInDto })
  @ApiOkResponse({ schema: { example: { success: true } } })
  @ApiUnauthorizedResponse()
  async signIn(
    @Body() dto: PasskeySignInDto,
    @Device() device: string | null,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const userId = await this.enter(dto)
    setSessionCookies(reply, await this.sessions.start(userId, device))
    await reply.send({ success: true })
  }

  /** For the mobile app that opened this browser: no session here, a link back. */
  @Post('app')
  @HttpCode(200)
  @ApiBody({ type: PasskeyForAppDto })
  @ApiOkResponse({ type: AppLinkDto })
  @ApiUnauthorizedResponse()
  async signInApp(@Body() dto: PasskeyForAppDto): Promise<AppLinkDto> {
    return { url: await this.handoffs.toApp(await this.enter(dto), dto.app) }
  }

  private async enter({ response }: PasskeySignInDto): Promise<string> {
    const userId = await this.passkeys.signIn(response)
    this.analytics.capture(userId, 'user_logged_in', { method: 'passkey' })
    return userId
  }
}
