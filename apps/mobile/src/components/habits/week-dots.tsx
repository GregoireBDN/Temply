import { space, useTheme } from '@temply/ui-native'
import { StyleSheet, View } from 'react-native'

const DOT = 8

/** The week of one habit, one dot a day. */
export function WeekDots({ week, today }: { week: boolean[]; today: number }) {
  const { colors } = useTheme()
  return (
    <View style={styles.dots}>
      {week.map((kept, day) => (
        <View
          key={day}
          style={[
            styles.dot,
            { backgroundColor: kept ? colors.primary : colors.mutedForeground },
            !kept && (day > today ? styles.ahead : styles.missed),
          ]}
        />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', gap: space.xs },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
  missed: { opacity: 0.35 },
  ahead: { opacity: 0.14 },
})
