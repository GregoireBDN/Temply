import { ApiProperty } from '@nestjs/swagger'
import {
  IsIn,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  MinLength,
} from 'class-validator'
import { AppChallengeField } from '#/auth/handoff/handoffs.dto'
import { PROVIDER_IDS } from './providers'
import type { ProviderId } from './providers'

const NONCE_MIN = 16
const NONCE_MAX = 128
const TOKEN_MAX = 8192
const NAME_MAX = 255

const providerList = { enum: PROVIDER_IDS, isArray: true } as const

/** The buttons an app shows: only the providers set up on this server. */
export class OAuthProvidersDto {
  @ApiProperty(providerList)
  web!: ProviderId[]

  @ApiProperty(providerList)
  native!: ProviderId[]

  /** Passkeys need HTTPS: a phone has no use for the page of a local server. */
  @ApiProperty({ type: Boolean })
  passkey!: boolean
}

export class OAuthStartDto {
  @IsOptional()
  @AppChallengeField()
  app?: string
}

/** What the phone's own sign-in sheet gave the app. */
export class NativeIdentityDto {
  @ApiProperty({ enum: PROVIDER_IDS })
  @IsIn(PROVIDER_IDS)
  provider!: ProviderId

  @ApiProperty({ type: String })
  @IsString()
  @MinLength(1)
  @MaxLength(TOKEN_MAX)
  idToken!: string

  /** The provider was given its SHA-256, in hexadecimal. */
  @ApiProperty({ type: String })
  @IsString()
  @Length(NONCE_MIN, NONCE_MAX)
  nonce!: string

  /** Apple gives the name to the app only, on the first sign-in. */
  @ApiProperty({ type: String, required: false })
  @IsOptional()
  @IsString()
  @Length(1, NAME_MAX)
  name?: string
}
