import { useTheme } from '@temply/ui-native'

/** A route that rises from the bottom, in the system's own sheet. */
export function useSheetOptions() {
  const { colors } = useTheme()
  return {
    presentation: 'formSheet',
    sheetAllowedDetents: 'fitToContents',
    sheetGrabberVisible: true,
    headerShown: false,
    contentStyle: { backgroundColor: colors.popover },
  } as const
}
