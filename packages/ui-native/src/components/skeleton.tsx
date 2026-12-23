import { useEffect, useState } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import type { DimensionValue } from 'react-native'
import { TOUCH_TARGET, corner, space, useTheme } from '../theme'
import { useReducedMotion } from '../use-reduced-motion'
import { List } from './list'

const FAINT = 0.45
const PULSE_MS = 800

/**
 * The shape of something still loading, at the size it will have, so nothing
 * moves when it arrives. Still when the user asked for less motion.
 */
export function Skeleton({
  width = '100%',
  height = space.lg,
}: {
  width?: DimensionValue
  height?: number
}) {
  const { colors } = useTheme()
  const [opacity] = useState(() => new Animated.Value(1))
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return
    const to = (toValue: number) =>
      Animated.timing(opacity, {
        toValue,
        duration: PULSE_MS,
        useNativeDriver: true,
      })
    const pulse = Animated.loop(Animated.sequence([to(FAINT), to(1)]))
    pulse.start()
    return () => {
      pulse.stop()
      opacity.setValue(1)
    }
  }, [opacity, reduced])

  return (
    <Animated.View
      style={[
        styles.shape,
        { width, height, opacity, backgroundColor: colors.input },
      ]}
    />
  )
}

/** Rows still loading, in place of a `List`. */
export function SkeletonList({
  rows = 3,
  label = 'Chargement',
}: {
  rows?: number
  /** Read by VoiceOver and TalkBack in place of the shapes. */
  label?: string
}) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
    >
      <List>
        {Array.from({ length: rows }, (_, index) => (
          <View key={index} style={styles.row}>
            <Skeleton width={index % 2 ? '35%' : '50%'} />
            <Skeleton width="20%" />
          </View>
        ))}
      </List>
    </View>
  )
}

const styles = StyleSheet.create({
  shape: { borderRadius: corner.control / 2 },
  row: {
    minHeight: TOUCH_TARGET + space.sm,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
})
