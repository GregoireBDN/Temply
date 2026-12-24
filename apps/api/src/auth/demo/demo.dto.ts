import { ApiProperty } from '@nestjs/swagger'

export class DemoStatusDto {
  @ApiProperty({ type: Boolean })
  available!: boolean
}
