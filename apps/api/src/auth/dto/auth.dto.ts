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

/** A session for the mobile app. The web app never receives this: it has cookies. */
export class SessionTokensDto {
  @ApiProperty({ type: String })
  accessToken!: string

  @ApiProperty({ type: String })
  refreshToken!: string
}
