import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBody,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { CurrentUser } from '#/auth/decorators/current-user.decorator'
import { ConfirmedGuard } from '#/auth/guards/confirmed.guard'
import { JwtGuard } from '#/auth/guards/jwt.guard'
import type { SessionUser } from '#/auth/guards/jwt.guard'
import { WithoutOwnerScope } from '#/database/owner-scope.interceptor'
import {
  RecoveryCodesDto,
  SecondFactorDto,
  TotpSetupDto,
  TurnOnSecondFactorDto,
} from './second-factor.dto'
import { SecondFactorService } from './second-factor.service'

/** The authenticator app and the recovery codes of the account. */
@ApiTags('Second factor')
@ApiCookieAuth('token')
@ApiUnauthorizedResponse()
@ApiForbiddenResponse({ description: 'Confirm it is you first.' })
@UseGuards(JwtGuard)
@WithoutOwnerScope()
@Controller('auth/second-factor')
export class SecondFactorController {
  constructor(private readonly secondFactor: SecondFactorService) {}

  @Get()
  @ApiOkResponse({ type: SecondFactorDto })
  status(@CurrentUser() { sub }: SessionUser): Promise<SecondFactorDto> {
    return this.secondFactor.status(sub)
  }

  @Post('setup')
  @UseGuards(ConfirmedGuard)
  @ApiCreatedResponse({ type: TotpSetupDto })
  setUp(@CurrentUser() { sub }: SessionUser): Promise<TotpSetupDto> {
    return this.secondFactor.setUp(sub)
  }

  @Post()
  @UseGuards(ConfirmedGuard)
  @ApiBody({ type: TurnOnSecondFactorDto })
  @ApiCreatedResponse({ type: RecoveryCodesDto })
  async turnOn(
    @CurrentUser() { sub }: SessionUser,
    @Body() dto: TurnOnSecondFactorDto,
  ): Promise<RecoveryCodesDto> {
    return { codes: await this.secondFactor.turnOn(sub, dto.code) }
  }

  @Delete()
  @HttpCode(204)
  @UseGuards(ConfirmedGuard)
  @ApiNoContentResponse()
  turnOff(@CurrentUser() { sub }: SessionUser): Promise<void> {
    return this.secondFactor.turnOff(sub)
  }

  @Post('recovery-codes')
  @UseGuards(ConfirmedGuard)
  @ApiCreatedResponse({ type: RecoveryCodesDto })
  async renewRecoveryCodes(
    @CurrentUser() { sub }: SessionUser,
  ): Promise<RecoveryCodesDto> {
    return { codes: await this.secondFactor.renewRecoveryCodes(sub) }
  }
}
