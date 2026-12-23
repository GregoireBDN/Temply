import { ApiProperty } from '@nestjs/swagger'
import { IsString, MaxLength } from 'class-validator'
import { CodeField, TokenField } from '#/auth/dto/fields'

const CODE_MAX = 32

export class SecondFactorDto {
  @ApiProperty({ type: Boolean })
  enabled!: boolean

  @ApiProperty({ type: Number })
  recoveryCodesLeft!: number
}

/** What the authenticator app reads: the link as a QR code, or the secret typed. */
export class TotpSetupDto {
  @ApiProperty({ type: String })
  secret!: string

  @ApiProperty({ type: String })
  uri!: string
}

export class TurnOnSecondFactorDto {
  @CodeField()
  code!: string
}

/** Shown once: only their hashes are kept. */
export class RecoveryCodesDto {
  @ApiProperty({ type: [String] })
  codes!: string[]
}

export class SecondStepDto {
  /** What the password step answered. */
  @TokenField()
  challenge!: string

  /** Of the authenticator app, or a recovery code. */
  @ApiProperty({ type: String, maxLength: CODE_MAX })
  @IsString()
  @MaxLength(CODE_MAX)
  code!: string
}
