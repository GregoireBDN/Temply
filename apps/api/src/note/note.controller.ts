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
  Query,
  UseGuards,
} from '@nestjs/common'
import {
  ApiBody,
  ApiCookieAuth,
  ApiCreatedResponse,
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
  ChangeNoteDto,
  ListNotesDto,
  NoteDto,
  NotePageDto,
  NoteSummaryDto,
  NoteSummaryQueryDto,
  WriteNoteDto,
} from './note.dto'
import { NoteService } from './note.service'

const NoteId = () => Param('id', ParseUUIDPipe)
const ApiNoteId = () => ApiParam({ name: 'id', type: String, format: 'uuid' })

/** The example of a private resource, to copy with its table (`note.schema.ts`). */
@ApiTags('Notes')
@ApiCookieAuth('token')
@ApiUnauthorizedResponse()
@UseGuards(JwtGuard)
@Controller('notes')
export class NoteController {
  constructor(private readonly notes: NoteService) {}

  @Get()
  @ApiQuery({ type: ListNotesDto })
  @ApiOkResponse({ type: NotePageDto })
  list(@Query() query: ListNotesDto): Promise<NotePageDto> {
    return this.notes.list(query)
  }

  /** Above `:id`, which would take « summary » for one. */
  @Get('summary')
  @ApiQuery({ type: NoteSummaryQueryDto })
  @ApiOkResponse({ type: NoteSummaryDto })
  summary(@Query() { timeZone }: NoteSummaryQueryDto): Promise<NoteSummaryDto> {
    return this.notes.summary(timeZone)
  }

  @Post()
  @ApiBody({ type: WriteNoteDto })
  @ApiCreatedResponse({ type: NoteDto })
  create(@Body() dto: WriteNoteDto): Promise<NoteDto> {
    return this.notes.create(dto)
  }

  @Get(':id')
  @ApiNoteId()
  @ApiOkResponse({ type: NoteDto })
  @ApiNotFoundResponse()
  get(@NoteId() id: string): Promise<NoteDto> {
    return this.notes.get(id)
  }

  @Patch(':id')
  @ApiNoteId()
  @ApiBody({ type: ChangeNoteDto })
  @ApiOkResponse({ type: NoteDto })
  @ApiNotFoundResponse()
  update(@NoteId() id: string, @Body() dto: ChangeNoteDto): Promise<NoteDto> {
    return this.notes.update(id, dto)
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoteId()
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(@NoteId() id: string): Promise<void> {
    return this.notes.remove(id)
  }
}
