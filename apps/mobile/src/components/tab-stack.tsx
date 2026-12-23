import { useTheme } from '@temply/ui-native'
import { Stack } from 'expo-router'

/** The screens of one tab, with the system's large title. */
export function TabStack({
  title,
  screens = {},
  sheets = [],
}: {
  title: string
  /** Title of each screen after the first, by route name. */
  screens?: Record<string, string>
  /** Routes that rise from the bottom; their content is a `Sheet`. */
  sheets?: string[]
}) {
  const { colors } = useTheme()
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title, headerLargeTitle: true }} />
      {Object.entries(screens).map(([name, screenTitle]) => (
        <Stack.Screen key={name} name={name} options={{ title: screenTitle }} />
      ))}
      {sheets.map((name) => (
        <Stack.Screen
          key={name}
          name={name}
          options={{
            presentation: 'formSheet',
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
            headerShown: false,
            contentStyle: { backgroundColor: colors.popover },
          }}
        />
      ))}
    </Stack>
  )
}
