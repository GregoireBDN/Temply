import { Injectable, Logger } from '@nestjs/common'
import { HealthIndicatorResult, HealthIndicatorService } from '@nestjs/terminus'
import { DatabaseService } from '#/database/database.service'

/**
 * Reports the database as up only after a real `SELECT 1` round-trip succeeds,
 * so `/health` reflects actual connectivity rather than a hard-coded `ok`.
 */
@Injectable()
export class DatabaseHealthIndicator {
  private readonly logger = new Logger(DatabaseHealthIndicator.name)

  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly databaseService: DatabaseService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key)
    try {
      await this.databaseService.ping()
      return indicator.up()
    } catch (error) {
      // The route is public: the reason, which names the server, goes to the log.
      this.logger.error(`Database unreachable: ${(error as Error).message}`)
      return indicator.down()
    }
  }
}
