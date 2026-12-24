import {
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Post,
  Res,
} from '@nestjs/common'
import { ApiOkResponse, ApiTags } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import type { FastifyReply } from 'fastify'
import { Device } from '#/auth/decorators/device.decorator'
import { setSessionCookies } from '#/auth/session-cookies'
import { env } from '#/config/env'
import { WithoutOwnerScope } from '#/database/owner-scope.interceptor'
import { THROTTLE_LIMITS, THROTTLE_TTL } from '#/throttle.config'
import { DemoStatusDto } from './demo.dto'
import { DemoService } from './demo.service'

/** Sign-in without an account, on the previews and the staging (`DEMO_ACCOUNT`). */
@ApiTags('Auth')
@WithoutOwnerScope()
@Controller('auth/demo')
export class DemoController {
  constructor(private readonly demo: DemoService) {}

  @Get()
  @ApiOkResponse({ type: DemoStatusDto })
  status(): DemoStatusDto {
    return { available: env.DEMO_ACCOUNT }
  }

  @Post()
  @Throttle({ default: { ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.demo } })
  @HttpCode(200)
  @ApiOkResponse({ schema: { example: { success: true } } })
  async signIn(@Device() device: string | null, @Res() reply: FastifyReply) {
    if (!env.DEMO_ACCOUNT) throw new NotFoundException()
    setSessionCookies(reply, await this.demo.signIn(device))
    await reply.send({ success: true })
  }
}
