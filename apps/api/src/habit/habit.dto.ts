import { ApiProperty } from '@nestjs/swagger'
import {
  IsString,
  IsTimeZone,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator'
import { HABIT_MAX_LENGTH } from './habit.schema'

export class HabitDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string

  @ApiProperty({ type: String })
  name!: string

  @ApiProperty({ type: [Boolean], description: 'Kept on each of the `days`' })
  week!: boolean[]

  @ApiProperty({
    type: Number,
    description: 'Days in a row up to today, or to yesterday until it is kept',
  })
  streak!: number

  @ApiProperty({ type: Number, description: 'The longest streak ever' })
  best!: number
}

/** All the habits with their week: one screen, one request. */
export class HabitBoardDto {
  @ApiProperty({
    type: [String],
    description: 'This week, from Monday to Sunday',
    example: ['2026-01-05'],
  })
  days!: string[]

  @ApiProperty({ type: Number, description: 'Place of today in `days`' })
  today!: number

  @ApiProperty({
    type: [Number],
    description: 'Habits kept on each day of this month, from the 1st',
  })
  month!: number[]

  @ApiProperty({ type: [HabitDto] })
  habits!: HabitDto[]
}

export class HabitBoardQueryDto {
  @ApiProperty({ type: String, example: 'Europe/Paris' })
  @IsTimeZone()
  timeZone!: string
}

export class WriteHabitDto {
  @ApiProperty({ type: String, minLength: 1, maxLength: HABIT_MAX_LENGTH })
  @IsString()
  @MinLength(1)
  @MaxLength(HABIT_MAX_LENGTH)
  name!: string
}

export class HabitDayDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  id!: string

  @ApiProperty({ type: String, example: '2026-01-05' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  day!: string
}
