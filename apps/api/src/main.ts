import './load-env'
import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify'
import fastifyHelmet from '@fastify/helmet'
import { SwaggerModule } from '@nestjs/swagger'
import { Logger } from 'nestjs-pino'
import { AppModule } from './app.module'
import { configureApp } from './config/configure-app'
import { env } from './config/env'
import { openApiDocument } from './config/openapi'
import { NotificationSender } from './notification'
import { genReqId, REQUEST_ID_HEADER } from './config/logger'

// The Swagger UI (/api/docs) is the only HTML page and relies on inline
// scripts/styles, so it gets a relaxed CSP — scoped to that route only,
// instead of weakening the policy for the whole API.
const SWAGGER_CSP = [
  `default-src 'self'`,
  `base-uri 'self'`,
  `object-src 'none'`,
  `script-src 'self' 'unsafe-inline'`,
  `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data: validator.swagger.io`,
].join('; ')

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    // Honour an inbound x-request-id (or mint one) as Fastify's req.id, which
    // nestjs-pino surfaces as `reqId` on every log line for the request.
    new FastifyAdapter({ genReqId, trustProxy: env.TRUSTED_PROXIES }),
    // Buffer bootstrap logs until the pino logger is wired in below, so even
    // early framework logs go through the structured logger.
    { bufferLogs: true },
  )

  // Route every Nest log (including the framework's own) through pino.
  app.useLogger(app.get(Logger))

  // Echo the correlation id back so callers can quote it when reporting issues.
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onRequest', (request, reply, done) => {
      reply.header(REQUEST_ID_HEADER, request.id)
      done()
    })

  // Same-origin check, cookies, body validation and the /api prefix.
  await configureApp(app)

  // Security headers (CSP, HSTS, X-Frame-Options, etc.). The default CSP is
  // strict: the API only returns JSON, so no inline scripts/styles are needed.
  await app.register(fastifyHelmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: [`'self'`],
        baseUri: [`'self'`],
        objectSrc: [`'none'`],
        scriptSrc: [`'self'`],
        styleSrc: [`'self'`],
        imgSrc: [`'self'`, 'data:'],
      },
    },
  })

  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onSend', (request, reply, payload, done) => {
      if (request.url.startsWith('/api/docs')) {
        reply.header('Content-Security-Policy', SWAGGER_CSP)
      }
      done(null, payload)
    })

  // Run onModuleDestroy hooks (e.g. draining the Postgres pool) on SIGTERM/SIGINT
  // so the process shuts down cleanly instead of dropping in-flight connections.
  app.enableShutdownHooks()

  // The API's map stays out of production.
  if (!env.isProduction) {
    SwaggerModule.setup('api/docs', app, openApiDocument(app), {
      jsonDocumentUrl: 'api/docs-json',
    })
  }

  const port = env.PORT
  await app.listen(port, env.HOST)
  app.get(NotificationSender).start()

  const logger = app.get(Logger)
  logger.log(`API running on http://localhost:${port}/api`)
  if (!env.isProduction)
    logger.log(`Swagger UI: http://localhost:${port}/api/docs`)
}

bootstrap()
