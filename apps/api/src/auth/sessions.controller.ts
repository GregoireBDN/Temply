import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common'
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { CurrentUser } from '#/auth/decorators/current-user.decorator'
import { SessionDto } from '#/auth/dto/session.dto'
import { JwtGuard } from '#/auth/guards/jwt.guard'
import type { SessionUser } from '#/auth/guards/jwt.guard'
import { SessionsService } from '#/auth/sessions.service'
import { WithoutOwnerScope } from '#/database/owner-scope.interceptor'

/**
 * The devices signed in to the account. A device signed out here loses its
 * access when its access token expires, within 15 minutes.
 */
@ApiTags('Sessions')
@ApiCookieAuth('token')
@ApiUnauthorizedResponse()
@UseGuards(JwtGuard)
@WithoutOwnerScope()
@Controller('auth/sessions')
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Get()
  @ApiOkResponse({ type: [SessionDto] })
  list(@CurrentUser() { sub, sid }: SessionUser): Promise<SessionDto[]> {
    return this.sessions.list(sub, sid)
  }

  /** Every device but this one. */
  @Delete()
  @HttpCode(204)
  @ApiNoContentResponse()
  async endOthers(@CurrentUser() { sub, sid }: SessionUser): Promise<void> {
    if (!sid) throw new UnauthorizedException()
    await this.sessions.endOthers(sub, sid)
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiParam({ name: 'id', type: String, format: 'uuid' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  async end(
    @CurrentUser() { sub }: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.sessions.end(sub, id)
  }
}
