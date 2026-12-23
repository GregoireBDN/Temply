import { HttpException, HttpStatus } from '@nestjs/common'

/** 429, with the wait in the `Retry-After` header the apps read. */
export class RetryLaterException extends HttpException {
  constructor(
    message: string,
    readonly seconds: number,
  ) {
    super(message, HttpStatus.TOO_MANY_REQUESTS)
  }
}
