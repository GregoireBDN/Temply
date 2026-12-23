import { typeScale } from '@temply/tokens'
import { StyleSheet, Text as NativeText } from 'react-native'
import type { TextProps as NativeTextProps } from 'react-native'
import { useTheme } from '../theme'

const variants = StyleSheet.create(typeScale)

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
