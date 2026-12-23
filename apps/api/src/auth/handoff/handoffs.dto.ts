import { applyDecorators } from '@nestjs/common'
import { ApiProperty } from '@nestjs/swagger'
import { IsString, Matches, MaxLength } from 'class-validator'
import { TokenField } from '#/auth/dto/fields'

const VERIFIER_MAX = 128

/** A SHA-256 in base64url. */
export const AppChallengeField = () =>
  applyDecorators(Matches(/^[\w-]{43}$/), ApiProperty({ type: String }))

export class HandoffDto {
  /** From the link that came back to the app. */
  @TokenField()
  code!: string

  /** The secret whose SHA-256 the app gave the browser. */
  @ApiProperty({ type: String, maxLength: VERIFIER_MAX })
  @IsString()
  @MaxLength(VERIFIER_MAX)
  verifier!: string
}
