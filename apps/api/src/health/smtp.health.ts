import { Injectable, Logger } from '@nestjs/common'
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus'
import { EmailService } from '#/email/email.service'

/**
 * Tells on `/health` whether emails can leave. Never fails the check: without
 * emails the app still works, and a restart would not bring them back.
 */
@Injectable()
export class SmtpHealthIndicator {
  private readonly logger = new Logger(SmtpHealthIndicator.name)

  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly emailService: EmailService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key)
    try {
      await this.emailService.verifyConnection()
      return indicator.up({ reachable: true })
    } catch (error) {
      this.logger.warn(`SMTP unreachable: ${(error as Error).message}`)
      return indicator.up({ reachable: false })
    }
  }
}
