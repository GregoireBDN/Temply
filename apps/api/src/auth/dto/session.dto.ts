import { ApiProperty } from '@nestjs/swagger'

/** One signed-in device. Never carries a token or its hash. */
export class SessionDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string

  /** Browser and system, e.g. `Safari · iPhone`; null when unknown. */
  @ApiProperty({ type: String, nullable: true, example: 'Safari · iPhone' })
  device!: string | null

  @ApiProperty({ type: String, format: 'date-time' })
  signedInAt!: Date

  /** To the nearest 15 minutes: the last renewal of the access token. */
  @ApiProperty({ type: String, format: 'date-time' })
  lastUsedAt!: Date

  /** The session making this request. */
  @ApiProperty({ type: Boolean })
  current!: boolean
}
