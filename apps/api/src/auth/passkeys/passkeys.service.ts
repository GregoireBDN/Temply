import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common'
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server'
import type {
  AuthenticationResponseJSON,
  RegistrationResponseJSON,
} from '@simplewebauthn/server'
import { and, asc, count, eq, gt, isNull, lt } from 'drizzle-orm'
import { AccountEvents } from '#/auth/account-events'
import { AUTH_ERRORS } from '#/auth/auth.constants'
import { env } from '#/config/env'
import { DatabaseService } from '#/database/database.service'
import {
  oauthAccountsTable,
  passkeyChallengesTable as challenges,
  passkeysTable as passkeys,
  usersTable,
} from '#/database/schema'
import type { PasskeyDto } from './passkeys.dto'

const APP_NAME = 'Temply'
const CHALLENGE_TTL_MS = 5 * 60 * 1000
const MAX_PASSKEYS = 20

/**
 * The site a passkey belongs to. A passkey never works on another domain:
 * changing the one of `APP_URL` loses them all.
 */
const ORIGIN = new URL(env.APP_URL).origin
const SITE = new URL(env.APP_URL).hostname

/** Face ID, a fingerprint or the phone's code, each time. */
const USER_VERIFICATION = 'required'

const LISTED = {
  id: passkeys.id,
  device: passkeys.device,
  createdAt: passkeys.createdAt,
  lastUsedAt: passkeys.lastUsedAt,
}

/** The question this answer is about, as the browser says it. */
function challengeOf(response: { response?: { clientDataJSON?: unknown } }) {
  try {
    const json = Buffer.from(
      String(response.response?.clientDataJSON),
      'base64url',
    )
    const { challenge } = JSON.parse(json.toString()) as { challenge?: unknown }
    return typeof challenge === 'string' ? challenge : ''
  } catch {
    return ''
  }
}

/**
 * Passkeys: created by a signed-in user, then enough to sign in, without even
 * an email. The library's own errors are never passed on.
 */
@Injectable()
export class PasskeysService {
  constructor(
    private readonly db: DatabaseService,
    private readonly events: AccountEvents,
  ) {}

  list(userId: string): Promise<PasskeyDto[]> {
    return this.db.db
      .select(LISTED)
      .from(passkeys)
      .where(eq(passkeys.userId, userId))
      .orderBy(asc(passkeys.createdAt))
  }

  async creationOptions(userId: string): Promise<object> {
    const [user] = await this.db.db
      .select({ email: usersTable.email, name: usersTable.name })
      .from(usersTable)
      .where(eq(usersTable.id, userId))
    if (!user) throw new UnauthorizedException()
    const existing = await this.db.db
      .select({ id: passkeys.credentialId })
      .from(passkeys)
      .where(eq(passkeys.userId, userId))
    if (existing.length >= MAX_PASSKEYS)
      throw new BadRequestException(AUTH_ERRORS.TOO_MANY_PASSKEYS)

    const options = await generateRegistrationOptions({
      rpName: APP_NAME,
      rpID: SITE,
      userID: new Uint8Array(Buffer.from(userId)),
      userName: user.email,
      userDisplayName: user.name,
      // The same phone is not registered twice.
      excludeCredentials: existing,
      // Kept by the phone, so signing in needs no email.
      authenticatorSelection: {
        residentKey: 'required',
        userVerification: USER_VERIFICATION,
      },
    })
    await this.ask(options.challenge, userId)
    return options
  }

  async create(
    userId: string,
    response: RegistrationResponseJSON,
    device: string | null,
  ): Promise<PasskeyDto> {
    const expectedChallenge = await this.answered(response, userId)
    const result = await verifyRegistrationResponse({
      response,
      expectedChallenge: expectedChallenge ?? '',
      expectedOrigin: ORIGIN,
      expectedRPID: SITE,
      requireUserVerification: true,
    }).catch(() => null)
    if (!expectedChallenge || !result?.verified)
      throw new BadRequestException(AUTH_ERRORS.INVALID_PASSKEY)

    const { credential } = result.registrationInfo
    const [created] = await this.db.db
      .insert(passkeys)
      .values({
        userId,
        credentialId: credential.id,
        publicKey: Buffer.from(credential.publicKey).toString('base64url'),
        counter: credential.counter,
        device,
      })
      .onConflictDoNothing({ target: passkeys.credentialId })
      .returning(LISTED)
    if (!created) throw new BadRequestException(AUTH_ERRORS.INVALID_PASSKEY)
    await this.events.emit(userId, { type: 'passkey_added' })
    return created
  }

  /** The person may have no other way in: the last one cannot be deleted. */
  async remove(userId: string, id: string): Promise<void> {
    await this.db.db.transaction(async (tx) => {
      // One at a time: two deletions together would each see the other passkey.
      const [user] = await tx
        .select({ passwordHash: usersTable.passwordHash })
        .from(usersTable)
        .where(eq(usersTable.id, userId))
        .for('update')
      const [removed] = await tx
        .delete(passkeys)
        .where(and(eq(passkeys.id, id), eq(passkeys.userId, userId)))
        .returning({ id: passkeys.id })
      if (!removed) throw new NotFoundException()

      const [left] = await tx
        .select({ total: count() })
        .from(passkeys)
        .where(eq(passkeys.userId, userId))
      const [linked] = await tx
        .select({ total: count() })
        .from(oauthAccountsTable)
        .where(eq(oauthAccountsTable.userId, userId))
      if (!user?.passwordHash && left.total + linked.total === 0)
        throw new ConflictException(AUTH_ERRORS.LAST_SIGN_IN_METHOD)
    })
    await this.events.emit(userId, { type: 'passkey_removed' })
  }

  async signInOptions(): Promise<object> {
    const options = await generateAuthenticationOptions({
      rpID: SITE,
      userVerification: USER_VERIFICATION,
    })
    await this.ask(options.challenge, null)
    return options
  }

  /** The user this passkey signs in; any refusal gives the same answer. */
  async signIn(response: AuthenticationResponseJSON): Promise<string> {
    const expectedChallenge = await this.answered(response, null)
    const [passkey] = await this.db.db
      .select()
      .from(passkeys)
      .where(eq(passkeys.credentialId, String(response.id)))
    if (!expectedChallenge || !passkey) throw this.refused()

    const result = await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin: ORIGIN,
      expectedRPID: SITE,
      requireUserVerification: true,
      credential: {
        id: passkey.credentialId,
        publicKey: new Uint8Array(Buffer.from(passkey.publicKey, 'base64url')),
        counter: passkey.counter,
      },
    }).catch(() => null)
    if (!result?.verified) throw this.refused()

    await this.db.db
      .update(passkeys)
      .set({
        counter: result.authenticationInfo.newCounter,
        lastUsedAt: new Date(),
      })
      .where(eq(passkeys.id, passkey.id))
    return passkey.userId
  }

  private async ask(challenge: string, userId: string | null): Promise<void> {
    await this.db.db
      .delete(challenges)
      .where(lt(challenges.expiresAt, new Date()))
    await this.db.db.insert(challenges).values({
      challenge,
      userId,
      expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
    })
  }

  /** Uses up the question this answers, whatever comes next: one try each. */
  private async answered(
    response: Parameters<typeof challengeOf>[0],
    userId: string | null,
  ): Promise<string | undefined> {
    const [asked] = await this.db.db
      .delete(challenges)
      .where(
        and(
          eq(challenges.challenge, challengeOf(response)),
          userId ? eq(challenges.userId, userId) : isNull(challenges.userId),
          gt(challenges.expiresAt, new Date()),
        ),
      )
      .returning({ challenge: challenges.challenge })
    return asked?.challenge
  }

  private refused(): UnauthorizedException {
    return new UnauthorizedException(AUTH_ERRORS.INVALID_PASSKEY)
  }
}
