import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import type { FastifyRequest } from 'fastify'
import { bearerToken } from '../bearer'

/** What an access token says: the user, and the session it belongs to. */
export interface SessionUser {
  sub: string
  /** Missing from a token signed before the sessions had one (15 minutes). */
  sid?: string
}

/** A session: the web app's cookie, or the mobile app's `Authorization: Bearer`. */
@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<FastifyRequest>()
    const token =
      bearerToken(request.headers?.authorization) ?? request.cookies?.['token']
    if (!token) throw new UnauthorizedException()
    try {
      const payload = this.jwt.verify<SessionUser>(token)
      ;(request as FastifyRequest & { user: SessionUser }).user = payload
      return true
    } catch {
      throw new UnauthorizedException()
    }
  }
}
