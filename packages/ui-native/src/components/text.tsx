import { StyleSheet, Text as NativeText } from 'react-native'
import type { TextProps as NativeTextProps } from 'react-native'
import { useTheme } from '../theme'

/** Sizes of the system's text styles: they grow with the user's setting. */
const variants = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22 },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 13, lineHeight: 18 },
})

export interface TextProps extends NativeTextProps {
  variant?: keyof typeof variants
  tone?: 'default' | 'muted' | 'destructive'
}

export function Text({
  variant = 'body',
  tone = 'default',
  style,
  ...props
}: TextProps) {
  const { colors } = useTheme()
  const color = {
    default: colors.foreground,
    muted: colors.mutedForeground,
    destructive: colors.destructive,
  }[tone]
  return <NativeText {...props} style={[variants[variant], { color }, style]} />
}
