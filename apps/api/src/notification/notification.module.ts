import { Module } from '@nestjs/common'
import { AuthModule } from '#/auth'
import { AccountNotifications } from './account-notifications'
import { NotificationController } from './notification.controller'
import { NotificationSender } from './notification-sender.service'
import { NotificationService } from './notification.service'
import { PushDevicesService } from './push-devices.service'
import { WEB_PUSH_SEND, webPushSend, WebPushService } from './web-push.service'

@Module({
  imports: [AuthModule],
  controllers: [NotificationController],
  providers: [
    NotificationService,
    NotificationSender,
    PushDevicesService,
    WebPushService,
    AccountNotifications,
    { provide: WEB_PUSH_SEND, useValue: webPushSend },
  ],
  exports: [NotificationService],
})
export class NotificationModule {}
