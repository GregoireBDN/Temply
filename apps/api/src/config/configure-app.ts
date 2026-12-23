import fastifyCookie from '@fastify/cookie'
import { ValidationPipe } from '@nestjs/common'
import type { NestFastifyApplication } from '@nestjs/platform-fastify'
import { registerSameOriginCheck } from './same-origin'

/**
 * What every request goes through, shared by `main.ts` and the route audit
 * (`app.routes.spec.ts`), so the audit tests the API as it really runs.
 */
export async function configureApp(app: NestFastifyApplication): Promise<void> {
  registerSameOriginCheck(app.getHttpAdapter().getInstance())
  await app.register(fastifyCookie)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )
  app.setGlobalPrefix('api')
}
