import type { ReactNode } from 'react'
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native'
import type { TextInputProps } from 'react-native'
import { TOUCH_TARGET, space, useTheme } from '../theme'
import { usePress } from '../use-press'
import type { PressAction } from '../use-press'
import { PressableScale } from './pressable-scale'
import { Text } from './text'

/** Under this width, a value goes above its action instead of being crushed. */
const VALUE_MIN = 110

export interface LineProps {
  /** What it is: « Nom », or « Cet appareil ». */
  label: string
  /** Its value: a text, or a control. */
  children?: ReactNode
  /** What can be done with it: a `LineAction`, a `Switch`. */
  action?: ReactNode
}

/** One thing in a `List`: its name, its value, and what can be done with it. */
export function Line({ label, children, action }: LineProps) {
  return (
    <View style={styles.line}>
      <View style={styles.words}>
        <Text variant="caption" tone="muted">
          {label}
        </Text>
        {typeof children === 'string' ? (
          <Text style={styles.value}>{children}</Text>
        ) : (
          children
        )}
      </View>
      {action}
    </View>
  )
}

export interface LineActionProps {
  children: string
  /** Read by VoiceOver and TalkBack when the word alone is not enough. */
  label?: string
  onPress: PressAction
  disabled?: boolean
}

/** What can be done with a line: a word in the colour of the actions. */
export function LineAction({
  children,
  label = children,
  onPress,
  disabled = false,
}: LineActionProps) {
  const { colors } = useTheme()
  const { busy, press } = usePress(onPress)
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      hitSlop={{ left: space.md, right: space.lg }}
      onPress={press}
      style={[styles.action, disabled && styles.disabled]}
    >
      <Text
        style={[styles.value, { color: colors.primary }, busy && styles.hidden]}
      >
        {children}
      </Text>
      {busy ? (
        <View style={styles.spinner}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : null}
    </PressableScale>
  )
}

/** Typed where the value stands, at the same size: nothing moves. */
export function LineInput({
  label,
  ...input
}: Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  /** Read by VoiceOver and TalkBack. */
  label: string
}) {
  const { colors, scheme } = useTheme()
  return (
    <TextInput
      {...input}
      accessibilityLabel={label}
      keyboardAppearance={scheme}
      selectionColor={colors.primary}
      placeholderTextColor={colors.mutedForeground}
      style={[styles.input, { color: colors.foreground }]}
    />
  )
}

const styles = StyleSheet.create({
  line: {
    minHeight: 68,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    columnGap: space.lg,
  },
  words: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: VALUE_MIN,
    gap: space.xs / 2,
  },
  value: { fontWeight: '500' },
  action: { minHeight: TOUCH_TARGET, justifyContent: 'center' },
  /** The word keeps its room, so the line does not change size. */
  hidden: { opacity: 0 },
  spinner: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  disabled: { opacity: 0.45 },
  input: { fontSize: 17, fontWeight: '500', padding: 0, minHeight: 22 },
})
