import { ApiProperty } from '@nestjs/swagger'
import {
  CodeField,
  EmailField,
  NameField,
  PasswordField,
  TokenField,
} from './fields'

export class RegisterDto {
  @EmailField()
  email!: string

  @NameField()
  name!: string

  @PasswordField()
  password!: string
}

export class LoginDto {
  @EmailField()
  email!: string

  @PasswordField()
  password!: string
}

export class ForgotPasswordDto {
  @EmailField()
  email!: string
}

export class VerifyEmailDto {
  @TokenField()
  token!: string
}

export class ResetPasswordDto {
  @TokenField()
  token!: string

  @PasswordField()
  password!: string
}

export class VerifyEmailCodeDto {
  @CodeField()
  code!: string
}

export class ResetPasswordCodeDto {
  @EmailField()
  email!: string

  @CodeField()
  code!: string

  @PasswordField()
  password!: string
}

/** The mobile app sends back the refresh token it keeps in the phone's keychain. */
export class RefreshTokenDto {
  @TokenField()
  refreshToken!: string
}

/** The web app's sign-in: the cookies are there, unless a code is asked first. */
export class LoginResultDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'To send with the code to `second-step`.',
  })
  challenge!: string | null
}

/** A session for the mobile app. The web app never receives this: it has cookies. */
export class SessionTokensDto {
  @ApiProperty({ type: String })
  accessToken!: string

  @ApiProperty({ type: String })
  refreshToken!: string
}

/** The mobile app's sign-in: one or the other. */
export class NativeLoginResultDto {
  @ApiProperty({ type: SessionTokensDto, required: false })
  session?: SessionTokensDto

  @ApiProperty({
    type: String,
    required: false,
    description: 'To send with the code to `second-step`.',
  })
  challenge?: string
}
