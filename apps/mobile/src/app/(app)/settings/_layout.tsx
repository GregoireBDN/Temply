import { TabStack } from '@/components/tab-stack'

export default function SettingsLayout() {
  return (
    <TabStack
      title="Réglages"
      screens={{
        name: 'Votre nom',
        devices: 'Appareils',
        notifications: 'Notifications',
      }}
    />
  )
}
