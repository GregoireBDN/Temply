import { TOUCH_TARGET, Text, usePress } from '@temply/ui-native'
import type { PressAction } from '@temply/ui-native'
import { Pressable, StyleSheet } from 'react-native'

const PRESSED = 0.6

/** Text to press inside a band. */
export function BandLink({
  children,
  onPress,
}: {
  children: string
  onPress: PressAction
}) {
  const { busy, press } = usePress(onPress)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy }}
      onPress={press}
      style={({ pressed }) => [
        styles.link,
        (pressed || busy) && { opacity: PRESSED },
      ]}
    >
      <Text style={styles.label}>{children}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  link: {
    minHeight: TOUCH_TARGET,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  label: { fontWeight: '500', textDecorationLine: 'underline' },
})
