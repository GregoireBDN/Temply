import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Pressable } from 'react-native'
import type { PressableProps, StyleProp, ViewStyle } from 'react-native'

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

const PRESSED_SCALE = 0.97
/** Follows the finger down at once, comes back a little slower. */
const DOWN_MS = 90
const UP_MS = 180

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced)
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduced,
    )
    return () => subscription.remove()
  }, [])
  return reduced
}

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>
}

/**
 * A surface that gives way under the finger. Still when the user asked the
 * system for less motion.
 */
export function PressableScale({ style, ...props }: PressableScaleProps) {
  const [scale] = useState(() => new Animated.Value(1))
  const reduced = useReducedMotion()

  function animate(toValue: number, duration: number) {
    if (reduced) return
    Animated.timing(scale, { toValue, duration, useNativeDriver: true }).start()
  }

  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event) => {
        animate(PRESSED_SCALE, DOWN_MS)
        props.onPressIn?.(event)
      }}
      onPressOut={(event) => {
        animate(1, UP_MS)
        props.onPressOut?.(event)
      }}
      style={[style, { transform: [{ scale }] }]}
    />
  )
}
