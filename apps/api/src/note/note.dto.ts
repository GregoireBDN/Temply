import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsTimeZone,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator'
import { NOTE_MAX_LENGTH } from './note.schema'

export class NoteDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string

  @ApiProperty({ type: String })
  text!: string

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  doneAt!: Date | null

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date
}

export class WriteNoteDto {
  @ApiProperty({ type: String, minLength: 1, maxLength: NOTE_MAX_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(NOTE_MAX_LENGTH)
  text!: string
}

/** What a change leaves out stays as it was. */
export class ChangeNoteDto extends PartialType(WriteNoteDto) {
  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @IsBoolean()
  done?: boolean
}

export const NOTE_STATES = ['open', 'done'] as const
export const NOTE_SORTS = ['newest', 'oldest', 'text', 'ticked'] as const
export const NOTES_PAGE = 30
const NOTES_PAGE_MAX = 100
const SEARCH_MAX_LENGTH = 100
/** Far past any real list, and still a number PostgreSQL accepts. */
const OFFSET_MAX = 1_000_000

/** Copy it for a list that is searched, filtered, sorted and read by pages. */
export class ListNotesDto {
  @ApiPropertyOptional({ type: String, maxLength: SEARCH_MAX_LENGTH })
  @IsOptional()
  @IsString()
  @MaxLength(SEARCH_MAX_LENGTH)
  search?: string

  @ApiPropertyOptional({ enum: NOTE_STATES, description: 'All when left out' })
  @IsOptional()
  @IsIn(NOTE_STATES)
  state?: (typeof NOTE_STATES)[number]

  @ApiPropertyOptional({ enum: NOTE_SORTS, default: 'newest' })
  @IsOptional()
  @IsIn(NOTE_SORTS)
  sort: (typeof NOTE_SORTS)[number] = 'newest'

  @ApiPropertyOptional({ type: Number, minimum: 0, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(OFFSET_MAX)
  offset: number = 0

  @ApiPropertyOptional({
    type: Number,
    minimum: 1,
    maximum: NOTES_PAGE_MAX,
    default: NOTES_PAGE,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(NOTES_PAGE_MAX)
  limit: number = NOTES_PAGE
}

export class NotePageDto {
  @ApiProperty({ type: [NoteDto] })
  items!: NoteDto[]

  @ApiProperty({ type: Number, description: 'Of the whole search' })
  total!: number
}

export class NoteSummaryQueryDto {
  @ApiProperty({ type: String, example: 'Europe/Paris' })
  @IsTimeZone()
  timeZone!: string
}

/** The figures of the dashboard. */
export class NoteSummaryDto {
  @ApiProperty({ type: Number })
  open!: number

  @ApiProperty({ type: Number })
  done!: number

  @ApiProperty({ type: Number, description: 'To do for more than a week' })
  waiting!: number

  @ApiProperty({
    type: [Number],
    description: 'Ticked off each day of this week, from Monday to Sunday',
  })
  week!: number[]

  @ApiProperty({ type: Number, description: 'Place of today in `week`' })
  today!: number

  @ApiProperty({
    type: Number,
    description: 'Ticked off last week, up to the same day and hour',
  })
  lastWeek!: number
}
