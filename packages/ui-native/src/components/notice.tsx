import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { corner, space, useTheme } from '../theme'
import { Text } from './text'

/** A message inside the page: what happened, and what to do about it. */
export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'success' | 'warning' | 'error'
  children: string
}) {
  const { colors } = useTheme()
  const [surface, label] = {
    info: [colors.accent, colors.accentForeground],
    success: [colors.success, colors.successForeground],
    warning: [colors.warning, colors.warningForeground],
    error: [colors.destructive, colors.destructiveForeground],
  }[tone]
  return (
    <View
      accessibilityRole="alert"
      style={[styles.notice, { backgroundColor: surface }]}
    >
      <Text variant="label" style={{ color: label }}>
        {children}
      </Text>
    </View>
  )
}

/** Nothing to show yet, or nothing could be loaded. */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <View style={styles.empty}>
      <Text variant="heading" style={styles.center}>
        {title}
      </Text>
      {description ? (
        <Text tone="muted" style={styles.center}>
          {description}
        </Text>
      ) : null}
      {action}
    </View>
  )
}

const styles = StyleSheet.create({
  notice: { padding: space.lg, borderRadius: corner.control },
  empty: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: space.md,
    padding: space.xl,
  },
  center: { textAlign: 'center' },
})
