import { Stack } from 'expo-router'

/** The screens of one tab, with the system's large title. */
export function TabStack({
  title,
  screens = {},
}: {
  title: string
  /** Title of each screen after the first, by route name. */
  screens?: Record<string, string>
}) {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title, headerLargeTitle: true }} />
      {Object.entries(screens).map(([name, screenTitle]) => (
        <Stack.Screen key={name} name={name} options={{ title: screenTitle }} />
      ))}
    </Stack>
  )
}
