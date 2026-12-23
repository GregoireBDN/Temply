import { ApiProperty } from '@nestjs/swagger'
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

export class UserDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string

  @ApiProperty({ type: String })
  email!: string

  @ApiProperty({ type: String })
  name!: string

  @ApiProperty({ enum: ['light', 'dark', 'auto'] })
  theme!: 'light' | 'dark' | 'auto'

  @ApiProperty({ type: String, format: 'date-time', nullable: true, required: false })
  emailVerifiedAt!: string | null

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string
}

/** What the signed-in user may change about their account. */
export class UpdateProfileDto {
  @ApiProperty({ type: String, required: false, minLength: 1, maxLength: 255 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name?: string

  @ApiProperty({ enum: ['light', 'dark', 'auto'], required: false })
  @IsOptional()
  @IsIn(['light', 'dark', 'auto'])
  theme?: 'light' | 'dark' | 'auto'
}
