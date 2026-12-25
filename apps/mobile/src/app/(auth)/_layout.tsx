import { useTheme } from '@temply/ui-native'
import { Stack } from 'expo-router'

/**
 * The header is the system's, for its back button and its gesture, without a
 * title: the band under it, of the same colour, says it in large.
 */
export default function AuthLayout() {
  const { colors, bands } = useTheme()
  return (
    <Stack
      screenOptions={{
        headerTitle: '',
        headerStyle: { backgroundColor: bands.front },
        headerTintColor: colors.primaryForeground,
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="sign-up" />
      <Stack.Screen name="second-step" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="new-password" />
    </Stack>
  )
}
