import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { space, useTheme } from '../theme'
import { Text } from './text'

/**
 * The content of a sheet that rises from the bottom. The sheet itself is the
 * system's: it is a route listed in `sheets` of its `TabStack`. It takes the
 * height of this content, so nothing inside may use `flex: 1`.
 */
export function Sheet({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={[
        styles.sheet,
        {
          backgroundColor: colors.popover,
          paddingBottom: insets.bottom + space.lg,
        },
      ]}
    >
      <View style={styles.header}>
        <Text variant="heading" accessibilityRole="header">
          {title}
        </Text>
        {description ? <Text tone="muted">{description}</Text> : null}
      </View>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  sheet: {
    paddingHorizontal: space.lg,
    paddingTop: space.xl + space.sm,
    gap: space.lg,
  },
  header: { gap: space.xs },
})
