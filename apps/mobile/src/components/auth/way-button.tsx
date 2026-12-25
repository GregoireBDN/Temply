import {
  TOUCH_TARGET,
  Text,
  space,
  usePress,
  useTheme,
} from '@temply/ui-native'
import type { PressAction } from '@temply/ui-native'
import { SymbolView } from 'expo-symbols'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { BAND_HEIGHT } from './bands'

const PRESSED = 0.8
const ICON = 24

/** `front` for the first way in, `middle` for the next ones. */
export type Tone = 'front' | 'middle'

interface WayButtonProps {
  tone: Tone
  title: string
  /** The whole band: larger, with an arrow. */
  alone?: boolean
  /** What it asks for, when it is alone. */
  hint?: string
  /** For screen readers, when the title is only a name. */
  label?: string
  onPress: PressAction
}

/** A way in: the whole band, or its share of it. */
export function WayButton({
  tone,
  title,
  alone = false,
  hint,
  label = title,
  onPress,
}: WayButtonProps) {
  const { colors, bands } = useTheme()
  const { busy, press } = usePress(onPress)
  const color = tone === 'front' ? colors.primaryForeground : colors.foreground
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ busy }}
      onPress={press}
      style={({ pressed }) => [
        styles.way,
        alone && styles.alone,
        { backgroundColor: bands[tone] },
        pressed && { opacity: PRESSED },
      ]}
    >
      <View style={styles.words}>
        <Text variant={alone ? 'title' : 'heading'} style={{ color }}>
          {title}
        </Text>
        {hint ? (
          <Text variant="label" style={{ color }}>
            {hint}
          </Text>
        ) : null}
      </View>
      {busy ? <ActivityIndicator color={color} /> : null}
      {alone && !busy ? (
        <SymbolView
          name={{ ios: 'arrow.right', android: 'arrow_forward' }}
          size={ICON}
          tintColor={color}
        />
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  way: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: TOUCH_TARGET + space.xl,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  alone: { minHeight: BAND_HEIGHT },
  words: { flexShrink: 1, flexGrow: 1, gap: space.xs },
})
