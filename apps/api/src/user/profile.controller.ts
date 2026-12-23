import { Body, Controller, Delete, HttpCode, Patch, UseGuards } from '@nestjs/common'
import {
  ApiBody,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { CurrentUser } from '#/auth/decorators/current-user.decorator'
import { ConfirmedGuard, JwtGuard } from '#/auth'
import type { PublicUser } from '#/user/user.schema'
import { UserService } from '#/user/user.service'
import { UpdateProfileDto, UserDto } from './user.dto'

/**
 * The signed-in user's own account (read it with `GET /api/auth/me`). There is
 * deliberately no route taking a user id: every action applies to the session's
 * user only.
 */
@ApiTags('Profile')
@ApiCookieAuth('token')
@ApiUnauthorizedResponse()
@UseGuards(JwtGuard)
@Controller('profile')
export class ProfileController {
  constructor(private readonly userService: UserService) {}

  @Patch()
  @ApiBody({ type: UpdateProfileDto })
  @ApiOkResponse({ type: UserDto })
  update(
    @CurrentUser() { sub }: { sub: string },
    @Body() dto: UpdateProfileDto,
  ): Promise<PublicUser> {
    return this.userService.update(sub, dto)
  }

  @Delete()
  @HttpCode(204)
  @UseGuards(ConfirmedGuard)
  @ApiNoContentResponse()
  remove(@CurrentUser() { sub }: { sub: string }): Promise<void> {
    return this.userService.remove(sub)
  }
}
