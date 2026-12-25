import { Children, Fragment } from 'react'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { haptics } from '../haptics'
import { TOUCH_TARGET, corner, space, useTheme } from '../theme'
import { PressableScale } from './pressable-scale'
import { Text } from './text'

/** A card of rows with a hairline between them, as in the system settings. */
export function List({
  title,
  children,
}: {
  title?: string
  children: ReactNode
}) {
  const { colors } = useTheme()
  return (
    <View style={styles.section}>
      {title ? (
        <Text
          variant="label"
          tone="muted"
          accessibilityRole="header"
          style={styles.title}
        >
          {title}
        </Text>
      ) : null}
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Rows>{children}</Rows>
      </View>
    </View>
  )
}

/**
 * A hairline between two rows. A component that gives several rows to a `List`
 * puts them in a `Rows`, since the list only sees one child.
 */
export function Rows({ children }: { children: ReactNode }) {
  const { colors } = useTheme()
  return Children.toArray(children).map((row, index) => (
    <Fragment key={index}>
      {index > 0 ? (
        <View style={[styles.separator, { backgroundColor: colors.border }]} />
      ) : null}
      {row}
    </Fragment>
  ))
}

export interface ListRowProps {
  label: string
  /** On the right: a value, a switch, a chevron. */
  trailing?: ReactNode
  value?: string
  tone?: 'default' | 'destructive'
  onPress?: () => void
}

export function ListRow({
  label,
  value,
  trailing,
  tone = 'default',
  onPress,
}: ListRowProps) {
  const content = (
    <>
      <Text tone={tone} style={styles.label}>
        {label}
      </Text>
      {value ? (
        <Text tone="muted" numberOfLines={1} style={styles.value}>
          {value}
        </Text>
      ) : null}
      {trailing}
    </>
  )
  if (!onPress) return <View style={styles.row}>{content}</View>
  return (
    <PressableScale
      accessibilityRole="button"
      style={styles.row}
      onPress={() => {
        haptics.press()
        onPress()
      }}
    >
      {content}
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  title: { paddingHorizontal: space.lg },
  card: {
    borderRadius: corner.card,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: space.lg },
  row: {
    minHeight: TOUCH_TARGET + space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  label: { flexGrow: 1, flexShrink: 1 },
  value: { flexShrink: 2, textAlign: 'right' },
})
