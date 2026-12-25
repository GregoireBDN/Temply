import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { haptics } from '../haptics'
import { TOUCH_TARGET, corner, space, useTheme } from '../theme'
import type { Theme } from '../theme'
import { usePress } from '../use-press'
import type { PressAction } from '../use-press'
import { PressableScale } from './pressable-scale'
import { Text } from './text'

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive'

export interface ButtonProps {
  children: string
  onPress: PressAction
  variant?: Variant
  disabled?: boolean
}

function palette({ colors }: Theme, variant: Variant) {
  return {
    primary: { surface: colors.primary, label: colors.primaryForeground },
    secondary: { surface: colors.secondary, label: colors.secondaryForeground },
    ghost: { surface: 'transparent', label: colors.primary },
    destructive: {
      surface: colors.destructive,
      label: colors.destructiveForeground,
    },
  }[variant]
}

export function Button({
  children,
  onPress,
  variant = 'primary',
  disabled = false,
}: ButtonProps) {
  const { surface, label } = palette(useTheme(), variant)
  const { busy, press } = usePress(
    onPress,
    variant === 'destructive' ? haptics.warning : haptics.press,
  )

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={children}
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={press}
      style={[
        styles.button,
        { backgroundColor: surface },
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[styles.label, { color: label }, busy && styles.hidden]}
        numberOfLines={2}
      >
        {children}
      </Text>
      {busy ? (
        <View style={styles.spinner}>
          <ActivityIndicator color={label} />
        </View>
      ) : null}
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  button: {
    minHeight: TOUCH_TARGET + space.xs,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    borderRadius: corner.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontWeight: '600', textAlign: 'center' },
  /** The label keeps its room, so the button does not change size. */
  hidden: { opacity: 0 },
  spinner: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  disabled: { opacity: 0.45 },
})
