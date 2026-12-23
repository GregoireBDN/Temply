import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  SetMetadata,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { FastifyRequest } from 'fastify'
import { from, lastValueFrom, type Observable } from 'rxjs'
import { DatabaseService } from './database.service'

const WITHOUT_OWNER_SCOPE = 'withoutOwnerScope'

/**
 * For the routes of the account itself (sign-in, sessions, codes): they only
 * use tables without an owner, and some keep a write when they refuse, such as
 * the count of wrong codes, which a transaction would undo.
 */
export const WithoutOwnerScope = () => SetMetadata(WITHOUT_OWNER_SCOPE, true)

/**
 * Every signed-in request runs in one transaction that belongs to its user
 * (`JwtGuard` has set `request.user`). A route that fails undoes all its writes.
 */
@Injectable()
export class OwnerScopeInterceptor implements NestInterceptor {
  constructor(
    private readonly database: DatabaseService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<FastifyRequest & { user?: { sub: string } }>()
    const optedOut = this.reflector.getAllAndOverride<boolean>(
      WITHOUT_OWNER_SCOPE,
      [context.getHandler(), context.getClass()],
    )
    if (!request.user || optedOut) return next.handle()
    return from(
      this.database.asOwner(request.user.sub, () =>
        lastValueFrom(next.handle(), { defaultValue: undefined }),
      ),
    )
  }
}
