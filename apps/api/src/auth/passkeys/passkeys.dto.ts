import { ApiProperty } from '@nestjs/swagger'
import { AppChallengeField } from '#/auth/handoff/handoffs.dto'
import { IsObject } from 'class-validator'
import type {
  AuthenticationResponseJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/server'

export class PasskeyDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string

  /** The device it was made on. */
  @ApiProperty({ type: String, nullable: true })
  device!: string | null

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastUsedAt!: Date | null
}

/** What the browser is asked; its shape is the WebAuthn standard's. */
export class PasskeyOptionsDto {
  @ApiProperty({ type: Object, additionalProperties: true })
  options!: object
}

/** What the browser answered: checked by the WebAuthn library, not field by field. */
export class CreatePasskeyDto {
  @ApiProperty({ type: Object, additionalProperties: true })
  @IsObject()
  response!: RegistrationResponseJSON
}

export class PasskeySignInDto {
  @ApiProperty({ type: Object, additionalProperties: true })
  @IsObject()
  response!: AuthenticationResponseJSON
}

/** The same, in the browser a mobile app opened. */
export class PasskeyForAppDto extends PasskeySignInDto {
  @AppChallengeField()
  app!: string
}

export class AppLinkDto {
  @ApiProperty({ type: String })
  url!: string
}
