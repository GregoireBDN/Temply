import { ApiProperty } from '@nestjs/swagger'
import {
  IsBoolean,
  IsInt,
  IsTimeZone,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator'
import { KIND_NAMES, type NotificationKind } from './notification-kinds'
import { IsPushServiceUrl } from './push-services'
import { DAY_MINUTES } from './quiet-hours.rules'

const LAST_MINUTE = DAY_MINUTES - 1

export class KindChoiceDto {
  @ApiProperty({ type: Boolean, description: 'On the devices that accept it.' })
  @IsBoolean()
  push!: boolean

  @ApiProperty({ type: Boolean })
  @IsBoolean()
  email!: boolean
}

export class KindSettingDto extends KindChoiceDto {
  @ApiProperty({ enum: KIND_NAMES })
  kind!: NotificationKind

  @ApiProperty({ type: String, description: 'Its name, to show.' })
  label!: string

  @ApiProperty({ type: Boolean, description: 'This email always goes.' })
  emailLocked!: boolean
}

export class QuietHoursDto {
  @ApiProperty({ type: Boolean })
  @IsBoolean()
  enabled!: boolean

  @ApiProperty({
    type: Number,
    minimum: 0,
    maximum: LAST_MINUTE,
    description: 'Minutes after midnight, in `timeZone`.',
  })
  @IsInt()
  @Min(0)
  @Max(LAST_MINUTE)
  startMinute!: number

  @ApiProperty({ type: Number, minimum: 0, maximum: LAST_MINUTE })
  @IsInt()
  @Min(0)
  @Max(LAST_MINUTE)
  endMinute!: number

  @ApiProperty({ type: String, example: 'Europe/Paris' })
  @IsTimeZone()
  @MaxLength(64)
  timeZone!: string
}

export class NotificationSettingsDto {
  @ApiProperty({ type: [KindSettingDto] })
  kinds!: KindSettingDto[]

  @ApiProperty({ type: QuietHoursDto })
  quietHours!: QuietHoursDto

  @ApiProperty({
    type: Boolean,
    description: 'Whether the device of this session gets push notifications.',
  })
  thisDevice!: boolean

  @ApiProperty({
    type: String,
    description: 'What a browser needs to subscribe (`applicationServerKey`).',
  })
  pushKey!: string
}

/** What `PushSubscription.toJSON()` gives in a browser. */
export class BrowserDeviceDto {
  @ApiProperty({ type: String })
  @IsPushServiceUrl()
  endpoint!: string

  @ApiProperty({ type: String })
  @Matches(/^[\w-]{40,200}$/)
  p256dh!: string

  @ApiProperty({ type: String })
  @Matches(/^[\w-]{16,64}$/)
  auth!: string
}

export class PhoneDeviceDto {
  @ApiProperty({
    type: String,
    description: 'What `getExpoPushTokenAsync()` gives in the app.',
  })
  @Matches(/^ExponentPushToken\[[\w-]{1,100}\]$/)
  token!: string
}

export class TestPushDto {
  @ApiProperty({ type: Boolean })
  sent!: boolean
}
