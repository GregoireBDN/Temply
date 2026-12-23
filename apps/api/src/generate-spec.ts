import './load-env'
import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { AppModule } from './app.module'
import { openApiDocument } from './config/openapi'

async function generateSpec() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
    // Without this, Nest exits before the error below can be read.
    { logger: false, abortOnError: false },
  )

  app.setGlobalPrefix('api')

  const document = openApiDocument(app)
  const outPath = resolve(process.cwd(), 'openapi.json')
  writeFileSync(outPath, JSON.stringify(document, null, 2))
  console.log(`OpenAPI spec written to ${outPath}`)

  await app.close()
}

generateSpec().catch((err) => {
  console.error(err)
  process.exit(1)
})
