import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common'
import type { FastifyRequest } from 'fastify'
import { AUTH_ERRORS } from '#/auth/auth.constants'
import { SessionsService } from '#/auth/sessions.service'
import type { SessionUser } from './jwt.guard'

/**
 * For what hands over or destroys the account: a phone left unlocked, or a
 * stolen session, must not be enough. After `JwtGuard`, it lets through who
 * signed in, or confirmed (`auth/confirm`), in the last minutes.
 */
@Injectable()
export class ConfirmedGuard implements CanActivate {
  constructor(private readonly sessions: SessionsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context
      .switchToHttp()
      .getRequest<FastifyRequest & { user: SessionUser }>()
    if (await this.sessions.isConfirmed(user)) return true
    throw new ForbiddenException(AUTH_ERRORS.CONFIRMATION_REQUIRED)
  }
}
