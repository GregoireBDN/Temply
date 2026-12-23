import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import { CurrentUser } from '#/auth/decorators/current-user.decorator'
import { JwtGuard } from '#/auth/guards/jwt.guard'
import type { SessionUser } from '#/auth/guards/jwt.guard'
import { WithoutOwnerScope } from '#/database/owner-scope.interceptor'
import { THROTTLE_LIMITS, THROTTLE_TTL } from '#/throttle.config'
import {
  ConfirmCodeDto,
  ConfirmPasswordDto,
  ConfirmWaysDto,
} from './confirm.dto'
import { ConfirmService } from './confirm.service'

/** Proves again who is behind the session, before a sensitive action. */
@ApiTags('Confirm')
@ApiCookieAuth('token')
@ApiUnauthorizedResponse()
@UseGuards(JwtGuard)
@WithoutOwnerScope()
@Controller('auth/confirm')
export class ConfirmController {
  constructor(private readonly confirm: ConfirmService) {}

  @Get()
  @ApiOkResponse({ type: ConfirmWaysDto })
  async ways(@CurrentUser() session: SessionUser): Promise<ConfirmWaysDto> {
    return { password: await this.confirm.hasPassword(session) }
  }

  @Post('password')
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.login } })
  @HttpCode(204)
  @ApiBody({ type: ConfirmPasswordDto })
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  withPassword(
    @CurrentUser() session: SessionUser,
    @Body() dto: ConfirmPasswordDto,
  ): Promise<void> {
    return this.confirm.withPassword(session, dto.password)
  }

  @Post('email')
  @Throttle({
    default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.resendVerification },
  })
  @HttpCode(204)
  @ApiNoContentResponse()
  sendCode(@CurrentUser() session: SessionUser): Promise<void> {
    return this.confirm.sendCode(session)
  }

  @Post('code')
  @Throttle({
    default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.singleUseLink },
  })
  @HttpCode(204)
  @ApiBody({ type: ConfirmCodeDto })
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  withCode(
    @CurrentUser() session: SessionUser,
    @Body() dto: ConfirmCodeDto,
  ): Promise<void> {
    return this.confirm.withCode(session, dto.code)
  }
}
