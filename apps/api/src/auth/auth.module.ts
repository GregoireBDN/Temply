import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { AccountEvents } from '#/auth/account-events'
import { AuthController } from '#/auth/auth.controller'
import { NativeAuthController } from '#/auth/native-auth.controller'
import { AccountEmailsService } from '#/auth/account-emails.service'
import { EmailTokensService } from '#/auth/email-tokens.service'
import { AuthService } from '#/auth/auth.service'
import { SessionsController } from '#/auth/sessions.controller'
import { SessionsService } from '#/auth/sessions.service'
import { IdentitiesService } from '#/auth/oauth/identities.service'
import { NativeOAuthController } from '#/auth/oauth/native-oauth.controller'
import { OAuthController } from '#/auth/oauth/oauth.controller'
import { OAuthService } from '#/auth/oauth/oauth.service'
import {
  OAUTH_FETCH,
  OAUTH_PROVIDERS,
  oauthProvidersFromEnv,
} from '#/auth/oauth/providers'
import {
  PasskeySignInController,
  PasskeysController,
} from '#/auth/passkeys/passkeys.controller'
import { PasskeysService } from '#/auth/passkeys/passkeys.service'
import { AttemptsService } from '#/auth/attempts.service'
import { ConfirmController } from '#/auth/confirm/confirm.controller'
import { ConfirmService } from '#/auth/confirm/confirm.service'
import { ConfirmedGuard } from '#/auth/guards/confirmed.guard'
import { SecondFactorController } from '#/auth/second-factor/second-factor.controller'
import { SecondFactorService } from '#/auth/second-factor/second-factor.service'
import { DemoController } from '#/auth/demo/demo.controller'
import { NativeDemoController } from '#/auth/demo/native-demo.controller'
import { DemoService } from '#/auth/demo/demo.service'
import { HandoffsService } from '#/auth/handoff/handoffs.service'
import { JwtGuard } from '#/auth/guards/jwt.guard'
import { env } from '#/config/env'

@Module({
  imports: [
    JwtModule.register({
      secret: env.JWT_SECRET,
    }),
  ],
  controllers: [
    AuthController,
    ConfirmController,
    DemoController,
    SecondFactorController,
    NativeAuthController,
    NativeDemoController,
    NativeOAuthController,
    OAuthController,
    PasskeysController,
    PasskeySignInController,
    SessionsController,
  ],
  providers: [
    AccountEvents,
    AuthService,
    AttemptsService,
    ConfirmService,
    ConfirmedGuard,
    DemoService,
    SecondFactorService,
    SessionsService,
    PasskeysService,
    AccountEmailsService,
    EmailTokensService,
    OAuthService,
    IdentitiesService,
    HandoffsService,
    { provide: OAUTH_PROVIDERS, useFactory: () => oauthProvidersFromEnv(env) },
    { provide: OAUTH_FETCH, useValue: fetch },
    JwtGuard,
  ],
  exports: [
    AccountEvents,
    AuthService,
    ConfirmedGuard,
    DemoService,
    JwtGuard,
    JwtModule,
    SessionsService,
  ],
})
export class AuthModule {}
