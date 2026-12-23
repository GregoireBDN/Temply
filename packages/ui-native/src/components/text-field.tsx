import { useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'
import type { TextInputProps } from 'react-native'
import { TOUCH_TARGET, corner, space, useTheme } from '../theme'
import { Text } from './text'

export interface TextFieldProps extends Omit<
  TextInputProps,
  'style' | 'placeholderTextColor'
> {
  label: string
  /** Shown under the field, and read by VoiceOver and TalkBack. */
  error?: string
  /** Large spaced digits, for a `CodeField`. */
  code?: boolean
}

export function TextField({ label, error, code, ...input }: TextFieldProps) {
  const { colors, scheme } = useTheme()
  const [focused, setFocused] = useState(false)
  const border = error
    ? colors.destructive
    : focused
      ? colors.ring
      : colors.input

  return (
    <View style={styles.field}>
      <Text variant="label">{label}</Text>
      <TextInput
        {...input}
        accessibilityLabel={label}
        accessibilityHint={error}
        keyboardAppearance={scheme}
        placeholderTextColor={colors.mutedForeground}
        onFocus={(event) => {
          setFocused(true)
          input.onFocus?.(event)
        }}
        onBlur={(event) => {
          setFocused(false)
          input.onBlur?.(event)
        }}
        style={[
          styles.input,
          code && styles.code,
          {
            color: colors.foreground,
            backgroundColor: colors.card,
            borderColor: border,
          },
        ]}
      />
      {error ? (
        <Text
          variant="caption"
          tone="destructive"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  field: { gap: space.sm },
  input: {
    minHeight: TOUCH_TARGET + space.xs,
    paddingHorizontal: space.lg,
    borderWidth: 1,
    borderRadius: corner.control,
    fontSize: 17,
  },
  code: {
    fontSize: 28,
    fontWeight: '600',
    letterSpacing: 10,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    paddingVertical: space.md,
  },
})
