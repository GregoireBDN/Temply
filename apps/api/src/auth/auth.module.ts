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
    NativeAuthController,
    NativeOAuthController,
    OAuthController,
    PasskeysController,
    PasskeySignInController,
    SessionsController,
  ],
  providers: [
    AccountEvents,
    AuthService,
    SessionsService,
    PasskeysService,
    AccountEmailsService,
    EmailTokensService,
    OAuthService,
    IdentitiesService,
    { provide: OAUTH_PROVIDERS, useFactory: () => oauthProvidersFromEnv(env) },
    { provide: OAUTH_FETCH, useValue: fetch },
    JwtGuard,
  ],
  exports: [AccountEvents, AuthService, JwtGuard, JwtModule],
})
export class AuthModule {}
