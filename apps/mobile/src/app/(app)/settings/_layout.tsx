import { TabStack } from '@/components/tab-stack'

export default function SettingsLayout() {
  return (
    <TabStack
      title="Réglages"
      screens={{
        'confirm-email': 'Confirmer votre email',
        notifications: 'Notifications',
        'second-factor': 'Double vérification',
        'recovery-codes': 'Codes de secours',
      }}
    />
  )
}
