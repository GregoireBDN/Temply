import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import type { FastifyRequest } from 'fastify'
import type { SessionUser } from '../guards/jwt.guard'

// Extracts req.user set by JwtGuard — use with @UseGuards(JwtGuard) on the route.
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): SessionUser => {
    const req = ctx
      .switchToHttp()
      .getRequest<FastifyRequest & { user: SessionUser }>()
    return req.user
  },
)
