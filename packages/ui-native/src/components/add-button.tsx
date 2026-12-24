import { StyleSheet, View } from 'react-native'
import { haptics } from '../haptics'
import { TOUCH_TARGET, useTheme } from '../theme'
import { PressableScale } from './pressable-scale'

const DISC = 32
const PLUS = 14
const STROKE = 2

/** The « + » of a list, in the corner of its header. */
export function AddButton({
  label,
  onPress,
}: {
  /** For screen readers: « Nouvelle note ». */
  label: string
  onPress: () => void
}) {
  const { colors } = useTheme()
  const ink = { backgroundColor: colors.primaryForeground }
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptics.press()
        onPress()
      }}
      style={styles.target}
    >
      <View style={[styles.disc, { backgroundColor: colors.primary }]}>
        <View style={[styles.across, ink]} />
        <View style={[styles.down, ink]} />
      </View>
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  target: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disc: {
    width: DISC,
    height: DISC,
    borderRadius: DISC / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  across: { width: PLUS, height: STROKE, borderRadius: STROKE / 2 },
  down: {
    position: 'absolute',
    width: STROKE,
    height: PLUS,
    borderRadius: STROKE / 2,
  },
})
