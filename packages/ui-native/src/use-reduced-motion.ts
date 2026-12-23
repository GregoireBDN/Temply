import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/** Whether the user asked the system for less motion. */
export function useReducedMotion(): boolean {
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
