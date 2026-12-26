import {
  Controller,
  HttpCode,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common'
import { ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import { Device } from '#/auth/decorators/device.decorator'
import { SessionTokensDto } from '#/auth/dto/auth.dto'
import { NativeClientGuard } from '#/auth/guards/native-client.guard'
import { env } from '#/config/env'
import { WithoutOwnerScope } from '#/database/owner-scope.interceptor'
import { THROTTLE_LIMITS, THROTTLE_TTL } from '#/throttle.config'
import { DemoService } from './demo.service'

/** The demo account for the mobile app: the tokens instead of the cookies. */
@ApiTags('Native auth')
@WithoutOwnerScope()
@UseGuards(NativeClientGuard)
@Controller('auth/native/demo')
export class NativeDemoController {
  constructor(private readonly demo: DemoService) {}

  @Post()
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.demo } })
  @HttpCode(200)
  @ApiOkResponse({ type: SessionTokensDto })
  @ApiNotFoundResponse()
  signIn(@Device() device: string | null): Promise<SessionTokensDto> {
    if (!env.DEMO_ACCOUNT) throw new NotFoundException()
    return this.demo.signIn(device)
  }
}
