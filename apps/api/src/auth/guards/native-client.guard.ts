import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common'
import type { FastifyRequest } from 'fastify'

/**
 * Refuses browsers. These routes return the session tokens in the response, so
 * a script running in the web page could read them; the web app keeps its
 * tokens in `httpOnly` cookies instead. Browsers always send `Sec-Fetch-Site`
 * (or `Origin` on a write, for the older ones), and a page cannot remove them.
 */
@Injectable()
export class NativeClientGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { headers } = context.switchToHttp().getRequest<FastifyRequest>()
    if (headers['sec-fetch-site'] ?? headers.origin) {
      throw new ForbiddenException('Reserved to the mobile app')
    }
    return true
  }
}
