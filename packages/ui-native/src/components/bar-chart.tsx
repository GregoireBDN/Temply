import { StyleSheet, View } from 'react-native'
import { space, useTheme } from '../theme'
import { Text } from './text'

export interface Bar {
  label: string
  value: number
  /** `current` stands out; `ahead` has not happened yet and shows no value. */
  state?: 'current' | 'ahead'
}

const FULL = 96
/** A zero still shows where its bar stands. */
const ZERO = 4
const AHEAD = 26

/** A few values side by side, each written above its bar: no axis to read. */
export function BarChart({ bars }: { bars: readonly Bar[] }) {
  const { colors } = useTheme()
  const highest = Math.max(1, ...bars.map(({ value }) => value))
  return (
    <View style={styles.chart}>
      {bars.map(({ label, value, state }) => {
        const ahead = state === 'ahead'
        const height = ahead ? AHEAD : Math.max(ZERO, (value / highest) * FULL)
        return (
          <View
            key={label}
            accessible
            accessibilityLabel={ahead ? label : `${label}, ${value}`}
            style={styles.column}
          >
            {ahead ? null : (
              <Text variant="caption" style={styles.strong}>
                {value}
              </Text>
            )}
            <View
              style={[
                styles.bar,
                { height },
                ahead
                  ? [styles.ahead, { borderColor: colors.border }]
                  : { backgroundColor: colors.primary },
                !state && styles.past,
              ]}
            />
            <Text
              variant="caption"
              tone={state === 'current' ? 'default' : 'muted'}
              style={state === 'current' && styles.strong}
              numberOfLines={1}
            >
              {label}
            </Text>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  column: { flex: 1, alignItems: 'center', gap: space.xs },
  bar: { width: '100%', borderRadius: space.sm },
  past: { opacity: 0.3 },
  ahead: { borderWidth: 2, borderStyle: 'dashed' },
  strong: { fontWeight: '600' },
})
