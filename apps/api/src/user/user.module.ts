import { Module } from '@nestjs/common'
import { AuthModule } from '#/auth'
import { ProfileController } from '#/user/profile.controller'
import { UserService } from '#/user/user.service'

@Module({
  imports: [AuthModule],
  controllers: [ProfileController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
