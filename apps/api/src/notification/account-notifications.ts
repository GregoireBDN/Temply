import { Injectable, type OnModuleInit } from '@nestjs/common'
import { type AccountEvent, AccountEvents } from '#/auth'
import { DatabaseService } from '#/database/database.service'
import type {
  NotificationKind,
  NotificationMessage,
} from './notification-kinds'
import { NotificationService } from './notification.service'

const NOT_YOU = 'Ce n’est pas vous ?'

function describe(
  event: AccountEvent,
): NotificationMessage & { kind: NotificationKind } {
  switch (event.type) {
    case 'new_sign_in':
      return {
        kind: 'new_sign_in',
        title: 'Nouvelle connexion',
        body: `${event.device ?? 'Appareil inconnu'}. ${NOT_YOU} Déconnectez cet appareil.`,
        url: '/profile',
      }
    case 'password_changed':
      return {
        kind: 'account_security',
        title: 'Mot de passe modifié',
        body: `${NOT_YOU} Choisissez-en un nouveau tout de suite.`,
        url: '/auth',
      }
    case 'second_step_on':
      return {
        kind: 'account_security',
        title: 'Double vérification activée',
        body: `${NOT_YOU} Changez votre mot de passe.`,
        url: '/profile',
      }
    case 'second_step_off':
      return {
        kind: 'account_security',
        title: 'Double vérification désactivée',
        body: `${NOT_YOU} Réactivez-la et changez votre mot de passe.`,
        url: '/profile',
      }
    case 'passkey_added':
      return {
        kind: 'account_security',
        title: 'Passkey ajoutée',
        body: `${NOT_YOU} Supprimez-la et changez votre mot de passe.`,
        url: '/profile',
      }
    case 'passkey_removed':
      return {
        kind: 'account_security',
        title: 'Passkey supprimée',
        body: `${NOT_YOU} Changez votre mot de passe.`,
        url: '/profile',
      }
  }
}

/** Tells the user what happened to their account. */
@Injectable()
export class AccountNotifications implements OnModuleInit {
  constructor(
    private readonly events: AccountEvents,
    private readonly database: DatabaseService,
    private readonly notifications: NotificationService,
  ) {}

  onModuleInit(): void {
    this.events.listen((userId, event) => {
      const { kind, ...message } = describe(event)
      return this.database.asOwner(userId, () =>
        this.notifications.notify(kind, message),
      )
    })
  }
}
