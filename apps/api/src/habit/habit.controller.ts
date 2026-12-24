import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBody,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { JwtGuard } from '#/auth'
import {
  HabitBoardDto,
  HabitBoardQueryDto,
  HabitDayDto,
  WriteHabitDto,
} from './habit.dto'
import { HabitService } from './habit.service'

const HabitId = () => Param('id', ParseUUIDPipe)
const ApiHabitId = () => ApiParam({ name: 'id', type: String, format: 'uuid' })
const ApiDay = () =>
  ApiParam({ name: 'day', type: String, example: '2026-01-05' })

/** The example app: habits to keep each day. `pnpm create-app` leaves it out. */
@ApiTags('Habits')
@ApiCookieAuth('token')
@ApiUnauthorizedResponse()
@UseGuards(JwtGuard)
@Controller('habits')
export class HabitController {
  constructor(private readonly habits: HabitService) {}

  @Get()
  @ApiQuery({ type: HabitBoardQueryDto })
  @ApiOkResponse({ type: HabitBoardDto })
  board(@Query() { timeZone }: HabitBoardQueryDto): Promise<HabitBoardDto> {
    return this.habits.board(timeZone)
  }

  @Post()
  @HttpCode(204)
  @ApiBody({ type: WriteHabitDto })
  @ApiNoContentResponse()
  create(@Body() dto: WriteHabitDto): Promise<void> {
    return this.habits.create(dto)
  }

  @Patch(':id')
  @HttpCode(204)
  @ApiHabitId()
  @ApiBody({ type: WriteHabitDto })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  rename(@HabitId() id: string, @Body() dto: WriteHabitDto): Promise<void> {
    return this.habits.rename(id, dto)
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiHabitId()
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@HabitId() id: string): Promise<void> {
    return this.habits.remove(id)
  }

  @Put(':id/days/:day')
  @HttpCode(204)
  @ApiHabitId()
  @ApiDay()
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  keep(@Param() day: HabitDayDto): Promise<void> {
    return this.habits.keep(day)
  }

  @Delete(':id/days/:day')
  @HttpCode(204)
  @ApiHabitId()
  @ApiDay()
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  forget(@Param() day: HabitDayDto): Promise<void> {
    return this.habits.forget(day)
  }
}
