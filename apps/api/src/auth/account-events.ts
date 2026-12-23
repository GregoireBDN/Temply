import { Injectable, Logger } from '@nestjs/common'

/** What the owner of an account should hear about. */
export type AccountEvent =
  | { type: 'new_sign_in'; device: string | null }
  | { type: 'password_changed' }
  | { type: 'passkey_added' }
  | { type: 'passkey_removed' }
  | { type: 'second_step_on' }
  | { type: 'second_step_off' }

type Listener = (userId: string, event: AccountEvent) => Promise<void>

/**
 * Lets the notifications follow what happens to an account, without sign-in
 * depending on them.
 */
@Injectable()
export class AccountEvents {
  private readonly logger = new Logger(AccountEvents.name)
  private readonly listeners: Listener[] = []

  listen(listener: Listener): void {
    this.listeners.push(listener)
  }

  /** Call it once the change is saved. Never fails: the change stands. */
  async emit(userId: string, event: AccountEvent): Promise<void> {
    for (const listener of this.listeners) {
      try {
        await listener(userId, event)
      } catch (error) {
        const name = error instanceof Error ? error.name : 'unknown error'
        this.logger.error(`${event.type} not told: ${name}`)
      }
    }
  }
}
