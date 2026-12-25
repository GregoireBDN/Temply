import {
  TOUCH_TARGET,
  Text,
  codeInput,
  corner,
  space,
  useTheme,
} from '@temply/ui-native'
import { SymbolView } from 'expo-symbols'
import { useRef, useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import type { TextInputProps } from 'react-native'
import type { ComponentRef } from 'react'

const EYE = 22

interface BandFieldProps extends Omit<
  TextInputProps,
  'style' | 'placeholderTextColor' | 'secureTextEntry'
> {
  label: string
  error?: string | undefined
  /** Hidden, with an eye to show it. */
  password?: boolean
  /** Large spaced digits. */
  code?: boolean
}

/**
 * The label stays inside the field, and the error comes next to it: nothing
 * moves when it shows.
 */
export function BandField({
  label,
  error,
  password = false,
  code,
  ...input
}: BandFieldProps) {
  const { colors, scheme } = useTheme()
  const [focused, setFocused] = useState(false)
  const [shown, setShown] = useState(false)
  const field = useRef<ComponentRef<typeof TextInput>>(null)
  const ring = focused ? colors.foreground : 'transparent'

  return (
    <Pressable
      // The label and the edges lead to the field too.
      accessible={false}
      onPress={() => field.current?.focus()}
      style={[
        styles.field,
        {
          backgroundColor: colors.card,
          borderColor: error ? colors.destructive : ring,
        },
      ]}
    >
      <View style={styles.column}>
        <View style={styles.top}>
          <Text variant="caption" tone="muted" accessible={false}>
            {label}
          </Text>
          {error ? (
            <Text
              variant="caption"
              tone="destructive"
              accessibilityLiveRegion="polite"
              style={styles.error}
            >
              {error}
            </Text>
          ) : null}
        </View>
        <TextInput
          {...input}
          ref={field}
          secureTextEntry={password && !shown}
          accessibilityLabel={label}
          accessibilityHint={error}
          keyboardAppearance={scheme}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholderTextColor={colors.mutedForeground}
          style={[
            styles.input,
            code && styles.code,
            { color: colors.foreground },
          ]}
        />
      </View>
      {password ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            shown ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
          }
          onPress={() => setShown(!shown)}
          style={styles.eye}
        >
          <SymbolView
            name={
              shown
                ? { ios: 'eye.slash', android: 'visibility_off' }
                : { ios: 'eye', android: 'visibility' }
            }
            size={EYE}
            tintColor={colors.mutedForeground}
          />
        </Pressable>
      ) : null}
    </Pressable>
  )
}

type OwnField = Pick<BandFieldProps, 'value' | 'error'> & {
  onChangeText: (value: string) => void
}

export function EmailField(props: OwnField) {
  return (
    <BandField
      label="Email"
      keyboardType="email-address"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      textContentType="username"
      {...props}
    />
  )
}

/** The code of an email or of the authenticator app. */
export function BandCodeField({ onChangeText, ...props }: OwnField) {
  return (
    <BandField
      label="Code"
      code
      autoFocus
      {...props}
      {...codeInput(onChangeText)}
    />
  )
}

const styles = StyleSheet.create({
  field: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.md,
    borderRadius: corner.control,
    borderWidth: 2,
  },
  column: { flex: 1, paddingVertical: space.sm, paddingRight: space.md },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: space.md,
  },
  error: { fontWeight: '600' },
  input: { padding: 0, minHeight: 24, fontSize: 17 },
  code: {
    fontWeight: '600',
    letterSpacing: 8,
    fontVariant: ['tabular-nums'],
  },
  eye: {
    width: TOUCH_TARGET,
    alignSelf: 'stretch',
    minHeight: TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
