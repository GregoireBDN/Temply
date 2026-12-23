import type { INestApplication } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'

/** The API's OpenAPI document: Swagger UI and the generated client read it. */
export function openApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Temply API')
    .setVersion('1.0')
    .addCookieAuth('token')
    .addBearerAuth()
    .build()
  return SwaggerModule.createDocument(app, config)
}
