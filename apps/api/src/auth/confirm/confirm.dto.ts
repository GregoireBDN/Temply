import { ApiProperty } from '@nestjs/swagger'
import { CodeField, PasswordField } from '#/auth/dto/fields'

/** How this account can prove who it is, besides a code by email. */
export class ConfirmWaysDto {
  @ApiProperty({ type: Boolean })
  password!: boolean
}

export class ConfirmPasswordDto {
  @PasswordField()
  password!: string
}

export class ConfirmCodeDto {
  @CodeField()
  code!: string
}
