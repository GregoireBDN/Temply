import { haptics, useTheme } from '@temply/ui-native'
import { NativeTabs } from 'expo-router/native-tabs'
import { PushNotifications } from '@/components/push-notifications'

/** The system's own tab bar. Icons: SF Symbols on iOS, Material on Android. */
export default function TabsLayout() {
  const { colors } = useTheme()
  return (
    <>
      <PushNotifications />
      <NativeTabs
        tintColor={colors.primary}
        screenListeners={{ tabPress: () => haptics.select() }}
      >
        <NativeTabs.Trigger name="(home)">
          <NativeTabs.Trigger.Label>Accueil</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="notes">
          <NativeTabs.Trigger.Label>Notes</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="checklist" md="checklist" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="habits">
          <NativeTabs.Trigger.Label>Habitudes</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="calendar" md="event_available" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="components">
          <NativeTabs.Trigger.Label>Composants</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" md="widgets" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="settings">
          <NativeTabs.Trigger.Label>Réglages</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="gearshape.fill" md="settings" />
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  )
}
