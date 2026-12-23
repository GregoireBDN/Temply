import type { KindSettingDto } from '@temply/api-client'

/** The name of each kind of `apps/api/src/notification/notification-kinds.ts`. */
export const KIND_LABELS: Record<KindSettingDto['kind'], string> = {
  new_sign_in: 'Nouvelle connexion',
  account_security: 'Sécurité du compte',
}
