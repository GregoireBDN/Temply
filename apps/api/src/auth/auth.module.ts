import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { AuthController } from '#/auth/auth.controller'
import { NativeAuthController } from '#/auth/native-auth.controller'
import { AccountEmailsService } from '#/auth/account-emails.service'
import { EmailTokensService } from '#/auth/email-tokens.service'
import { AuthService } from '#/auth/auth.service'
import { SessionsController } from '#/auth/sessions.controller'
import { SessionsService } from '#/auth/sessions.service'
import { JwtGuard } from '#/auth/guards/jwt.guard'
import { env } from '#/config/env'

@Module({
  imports: [
    JwtModule.register({
      secret: env.JWT_SECRET,
    }),
  ],
  controllers: [AuthController, NativeAuthController, SessionsController],
  providers: [
    AuthService,
    SessionsService,
    AccountEmailsService,
    EmailTokensService,
    JwtGuard,
  ],
  exports: [AuthService, JwtGuard, JwtModule],
})
export class AuthModule {}
