import { habitFigures } from '@temply/api-client'
import type { HabitBoardDto } from '@temply/api-client'
import { BarChart, Card, Text, space, useTheme } from '@temply/ui-native'
import { StyleSheet, View } from 'react-native'

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
const DOT = 8

/** What was kept this week, day by day, and the longest streak ever. */
export function HabitWeek({ board }: { board: HabitBoardDto }) {
  const { week, total, best } = habitFigures(board)
  const { today } = board
  return (
    <Card>
      <Text variant="label" tone="muted">
        Cette semaine
      </Text>
      <Text variant="figure">{total}</Text>
      {best > 1 ? (
        <Text variant="label">Record : {best} jours de suite</Text>
      ) : null}
      <View style={styles.chart}>
        <BarChart
          bars={DAYS.map((label, day) => ({
            label: day === today ? 'Auj.' : label,
            value: week[day] ?? 0,
            state:
              day === today ? 'current' : day > today ? 'ahead' : undefined,
          }))}
        />
      </View>
    </Card>
  )
}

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
  chart: { marginTop: space.md },
  dots: { flexDirection: 'row', gap: space.xs },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
  missed: { opacity: 0.35 },
  ahead: { opacity: 0.14 },
})
