import {
  ConflictException,
  Injectable,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common'
import * as bcrypt from 'bcryptjs'
import { and, eq } from 'drizzle-orm'
import { AnalyticsService } from '#/analytics/analytics.service'
import { DatabaseService } from '#/database/database.service'
import { oauthAccountsTable } from '#/auth/auth.schema'
import { AccountEmailsService } from '#/auth/account-emails.service'
import { SessionsService } from '#/auth/sessions.service'
import type { SessionTokens } from '#/auth/sessions.service'
import { env } from '#/config/env'
import { publicUserColumns, usersTable } from '#/user/user.schema'
import { AUTH_ERRORS, BCRYPT_SALT_ROUNDS } from './auth.constants'
import type { LoginDto, RegisterDto } from './dto/auth.dto'

interface OAuthTokens {
  idToken(): string
}

interface ProviderIdentity {
  provider: 'google' | 'apple'
  providerId: string
  email: string
  name: string
}

interface OAuthProvider {
  createAuthorizationURL(
    state: string,
    codeVerifierOrScopes: string | string[],
    scopes?: string[],
  ): URL
  validateAuthorizationCode(
    code: string,
    codeVerifier?: string,
  ): Promise<OAuthTokens>
}

interface ArcticModule {
  Google: new (
    clientId: string,
    clientSecret: string,
    redirectURI: string,
  ) => OAuthProvider
  Apple: new (
    clientId: string,
    teamId: string,
    keyId: string,
    key: Uint8Array,
    redirectURI: string,
  ) => OAuthProvider
  generateState(): string
  generateCodeVerifier(): string
  decodeIdToken(token: string): unknown
}

@Injectable()
export class AuthService implements OnModuleInit {
  private arctic!: ArcticModule

  constructor(
    private readonly db: DatabaseService,
    private readonly sessions: SessionsService,
    private readonly accountEmails: AccountEmailsService,
    private readonly analytics: AnalyticsService,
  ) {}

  async onModuleInit() {
    this.arctic = (await import('arctic')) as unknown as ArcticModule
  }

  private get google(): OAuthProvider {
    return new this.arctic.Google(
      env.GOOGLE_CLIENT_ID,
      env.GOOGLE_CLIENT_SECRET,
      env.GOOGLE_REDIRECT_URI,
    )
  }

  private get apple(): OAuthProvider {
    return new this.arctic.Apple(
      env.APPLE_CLIENT_ID,
      env.APPLE_TEAM_ID,
      env.APPLE_KEY_ID,
      new TextEncoder().encode(env.APPLE_PRIVATE_KEY),
      env.APPLE_REDIRECT_URI,
    )
  }

  createGoogleAuthUrl() {
    const state = this.arctic.generateState()
    const codeVerifier = this.arctic.generateCodeVerifier()
    const url = this.google.createAuthorizationURL(state, codeVerifier, [
      'openid',
      'email',
      'profile',
    ])
    return { url: url.toString(), state, codeVerifier }
  }

  async handleGoogleCallback(
    code: string,
    codeVerifier: string,
    device: string | null,
  ) {
    const tokens = await this.google.validateAuthorizationCode(
      code,
      codeVerifier,
    )
    const claims = this.arctic.decodeIdToken(tokens.idToken()) as {
      sub: string
      email: string
      name: string
    }
    const { sub, email, name } = claims
    return this.signInWith(
      { provider: 'google', providerId: sub, email, name },
      device,
    )
  }

  createAppleAuthUrl() {
    const state = this.arctic.generateState()
    const url = this.apple.createAuthorizationURL(state, ['email', 'name'])
    return { url: url.toString(), state }
  }

  /** Apple gives the name once, on the very first sign-in. */
  async handleAppleCallback(
    code: string,
    name: string | undefined,
    device: string | null,
  ) {
    const tokens = await this.apple.validateAuthorizationCode(code)
    const claims = this.arctic.decodeIdToken(tokens.idToken()) as {
      sub: string
      email?: string
    }
    return this.signInWith(
      {
        provider: 'apple',
        providerId: claims.sub,
        email: claims.email ?? '',
        name: name || 'Apple User',
      },
      device,
    )
  }

  /** Opens a session for the account behind this identity, created if needed. */
  private async signInWith(
    { provider, providerId, email, name }: ProviderIdentity,
    device: string | null,
  ): Promise<SessionTokens> {
    const [existing] = await this.db.db
      .select()
      .from(oauthAccountsTable)
      .where(
        and(
          eq(oauthAccountsTable.provider, provider),
          eq(oauthAccountsTable.providerId, providerId),
        ),
      )

    if (existing) {
      this.analytics.capture(existing.userId, 'user_logged_in', {
        method: provider,
      })
      return this.sessions.start(existing.userId, device)
    }

    const [user] = await this.db.db
      .insert(usersTable)
      .values({ email, name })
      .returning()
    await this.db.db
      .insert(oauthAccountsTable)
      .values({ userId: user.id, provider, providerId })

    this.analytics.capture(user.id, 'user_signed_up', { method: provider })
    return this.sessions.start(user.id, device)
  }

  async register(
    dto: RegisterDto,
    device: string | null,
  ): Promise<SessionTokens> {
    const [existing] = await this.db.db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, dto.email))
    if (existing) throw new ConflictException(AUTH_ERRORS.EMAIL_IN_USE)

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS)
    const [user] = await this.db.db
      .insert(usersTable)
      .values({ email: dto.email, name: dto.name, passwordHash })
      .returning()

    await this.accountEmails.sendVerification(user)
    this.analytics.capture(user.id, 'user_signed_up', { method: 'password' })
    return this.sessions.start(user.id, device)
  }

  async login(dto: LoginDto, device: string | null): Promise<SessionTokens> {
    const [user] = await this.db.db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, dto.email))
    if (!user) throw new UnauthorizedException('Invalid credentials')
    if (!user.passwordHash)
      throw new UnauthorizedException('Please sign in with Google')

    const valid = await bcrypt.compare(dto.password, user.passwordHash)
    if (!valid) throw new UnauthorizedException('Invalid credentials')

    this.analytics.capture(user.id, 'user_logged_in', { method: 'password' })
    return this.sessions.start(user.id, device)
  }

  async getUser(userId: string) {
    const [user] = await this.db.db
      .select(publicUserColumns)
      .from(usersTable)
      .where(eq(usersTable.id, userId))
    return user
  }
}
