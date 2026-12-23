import { createParamDecorator } from '@nestjs/common'
import type { ExecutionContext } from '@nestjs/common'
import type { FastifyRequest } from 'fastify'
import { describeDevice } from '../device'

/** Coarse name of the device making the request, or null. */
export const Device = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string | null => {
    const { headers } = context.switchToHttp().getRequest<FastifyRequest>()
    const platform = headers['x-app-platform']
    return describeDevice({
      userAgent: headers['user-agent'],
      appPlatform: typeof platform === 'string' ? platform : undefined,
    })
  },
)
