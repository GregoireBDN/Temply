import type { ReactNode } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { space, useTheme } from '../theme'

export interface ScreenProps {
  children: ReactNode
  /** Set when no navigation header is shown: keeps clear of the notch. */
  withoutHeader?: boolean
  /** Centres a short content, such as a sign-in form. */
  centered?: boolean
}

/** The body of a screen: scrolls, avoids the keyboard and the notch. */
export function Screen({ children, withoutHeader, centered }: ScreenProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.fill, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentInsetAdjustmentBehavior={withoutHeader ? 'never' : 'automatic'}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={[
          styles.content,
          centered && styles.centered,
          withoutHeader && { paddingTop: insets.top + space.lg },
          { paddingBottom: insets.bottom + space.xl },
        ]}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: space.lg, gap: space.xl, flexGrow: 1 },
  centered: { justifyContent: 'center' },
})
