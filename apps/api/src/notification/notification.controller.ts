import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseEnumPipe,
  Post,
  Put,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import { CurrentUser, JwtGuard, type SessionUser } from '#/auth'
import { THROTTLE_LIMITS, THROTTLE_TTL } from '#/throttle.config'
import { KIND_NAMES, type NotificationKind } from './notification-kinds'
import {
  BrowserDeviceDto,
  KindChoiceDto,
  NotificationSettingsDto,
  PhoneDeviceDto,
  QuietHoursDto,
  TestPushDto,
} from './notification.dto'
import { NotificationService } from './notification.service'
import { PushDevicesService } from './push-devices.service'
import { WebPushService } from './web-push.service'

/** A device is the one of the session: there is no id to give. */
function sessionOf({ sid }: SessionUser): string {
  if (!sid) throw new UnauthorizedException()
  return sid
}

@ApiTags('Notifications')
@ApiCookieAuth('token')
@ApiUnauthorizedResponse()
@UseGuards(JwtGuard)
@Controller('notifications')
export class NotificationController {
  constructor(
    private readonly notifications: NotificationService,
    private readonly devices: PushDevicesService,
    private readonly webPush: WebPushService,
  ) {}

  @Get('settings')
  @ApiOkResponse({ type: NotificationSettingsDto })
  async settings(
    @CurrentUser() user: SessionUser,
  ): Promise<NotificationSettingsDto> {
    return {
      kinds: await this.notifications.kinds(),
      quietHours: await this.notifications.quietHours(),
      thisDevice: Boolean(await this.devices.find(sessionOf(user))),
      pushKey: this.webPush.publicKey,
    }
  }

  @Put('settings/kinds/:kind')
  @HttpCode(204)
  @ApiParam({ name: 'kind', enum: KIND_NAMES })
  @ApiBody({ type: KindChoiceDto })
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  chooseKind(
    @Param('kind', new ParseEnumPipe(KIND_NAMES)) kind: NotificationKind,
    @Body() dto: KindChoiceDto,
  ): Promise<void> {
    return this.notifications.chooseKind(kind, dto)
  }

  @Put('settings/quiet-hours')
  @HttpCode(204)
  @ApiBody({ type: QuietHoursDto })
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  chooseQuietHours(@Body() dto: QuietHoursDto): Promise<void> {
    return this.notifications.chooseQuietHours(dto)
  }

  /** Turns the notifications of this browser on. */
  @Put('device/browser')
  @HttpCode(204)
  @ApiBody({ type: BrowserDeviceDto })
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  saveBrowser(
    @CurrentUser() user: SessionUser,
    @Body() { endpoint, p256dh, auth }: BrowserDeviceDto,
  ): Promise<void> {
    return this.devices.save(sessionOf(user), {
      address: endpoint,
      p256dh,
      auth,
    })
  }

  /** Turns the notifications of this phone on. */
  @Put('device/phone')
  @HttpCode(204)
  @ApiBody({ type: PhoneDeviceDto })
  @ApiNoContentResponse()
  @ApiBadRequestResponse()
  savePhone(
    @CurrentUser() user: SessionUser,
    @Body() { token }: PhoneDeviceDto,
  ): Promise<void> {
    return this.devices.save(sessionOf(user), {
      address: token,
      p256dh: null,
      auth: null,
    })
  }

  @Delete('device')
  @HttpCode(204)
  @ApiNoContentResponse()
  removeDevice(@CurrentUser() user: SessionUser): Promise<void> {
    return this.devices.remove(sessionOf(user))
  }

  @Post('device/test')
  @HttpCode(200)
  @Throttle({
    default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.testPush },
  })
  @ApiOkResponse({ type: TestPushDto })
  @ApiNotFoundResponse()
  async test(@CurrentUser() user: SessionUser): Promise<TestPushDto> {
    return { sent: await this.devices.test(sessionOf(user)) }
  }
}
