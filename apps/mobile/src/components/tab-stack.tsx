import { Stack } from 'expo-router'
import { useSheetOptions } from './sheet-options'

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
  const sheet = useSheetOptions()
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title, headerLargeTitle: true }} />
      {Object.entries(screens).map(([name, screenTitle]) => (
        <Stack.Screen key={name} name={name} options={{ title: screenTitle }} />
      ))}
      {sheets.map((name) => (
        <Stack.Screen key={name} name={name} options={sheet} />
      ))}
    </Stack>
  )
}
