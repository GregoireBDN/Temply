import { Module } from '@nestjs/common'
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { LoggerModule } from 'nestjs-pino'
import { loggerParams } from './config/logger'
import { THROTTLE_LIMITS, THROTTLE_TTL } from './throttle.config'
import { AllExceptionsFilter } from '#/common/filters/all-exceptions.filter'
import { AnalyticsModule } from '#/analytics/analytics.module'
import { AuthModule } from '#/auth/auth.module'
import { DatabaseModule } from '#/database/database.module'
import { OwnerScopeInterceptor } from '#/database/owner-scope.interceptor'
import { EmailModule } from '#/email/email.module'
import { HabitModule } from '#/habit'
import { HealthModule } from '#/health/health.module'
import { NoteModule } from '#/note'
import { NotificationModule } from '#/notification'
import { UserModule } from '#/user/user.module'

@Module({
  imports: [
    // Structured JSON logging with a per-request correlation id (see logger.ts).
    LoggerModule.forRoot(loggerParams),
    // Global rate limiting: 60 requests / minute per IP by default.
    // Sensitive auth routes tighten this with route-level @Throttle() overrides.
    ThrottlerModule.forRoot({
      throttlers: [
        { name: 'default', ttl: THROTTLE_TTL, limit: THROTTLE_LIMITS.global },
      ],
    }),
    AnalyticsModule,
    DatabaseModule,
    EmailModule,
    UserModule,
    AuthModule,
    HabitModule,
    HealthModule,
    NoteModule,
    NotificationModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // Every signed-in request reads and writes the rows of its user only.
    { provide: APP_INTERCEPTOR, useClass: OwnerScopeInterceptor },
    // Normalises every unhandled exception into a uniform error envelope.
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
