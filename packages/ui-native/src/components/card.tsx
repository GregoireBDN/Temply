import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { haptics } from '../haptics'
import { corner, space, useTheme } from '../theme'
import { PressableScale } from './pressable-scale'

/** A surface that groups what belongs together. With `onPress`, one target. */
export function Card({
  children,
  onPress,
}: {
  children: ReactNode
  onPress?: () => void
}) {
  const style = [styles.card, { backgroundColor: useTheme().colors.card }]
  if (!onPress) return <View style={style}>{children}</View>
  return (
    <PressableScale
      accessibilityRole="button"
      style={style}
      onPress={() => {
        haptics.press()
        onPress()
      }}
    >
      {children}
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  card: {
    padding: space.lg,
    gap: space.sm,
    borderRadius: corner.card,
    borderCurve: 'continuous',
  },
})
