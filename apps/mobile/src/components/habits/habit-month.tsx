import { habitMonth } from '@temply/api-client'
import type { HabitBoardDto, MonthDay } from '@temply/api-client'
import { Card, Text, space, useTheme } from '@temply/ui-native'
import { StyleSheet, View } from 'react-native'

const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
/** How strong the colour is: none kept, some, most of them, all. */
const STRENGTH = [0, 0.18, 0.4, 1]
const CELL = 40

/** This month: the more habits kept on a day, the stronger its colour. */
export function HabitMonth({ board }: { board: HabitBoardDto }) {
  const { name, weeks, best } = habitMonth(board)
  return (
    <Card>
      <View style={styles.head}>
        <Text variant="heading" accessibilityRole="header">
          {`${name.charAt(0).toUpperCase()}${name.slice(1)}`}
        </Text>
        {best > 1 ? (
          <Text variant="caption" tone="muted">
            {`Record : ${best} jours`}
          </Text>
        ) : null}
      </View>
      <View style={styles.week} accessibilityElementsHidden aria-hidden>
        {DAYS.map((day, i) => (
          <Text key={i} variant="caption" tone="muted" style={styles.letter}>
            {day}
          </Text>
        ))}
      </View>
      {weeks.map((week, i) => (
        <View key={i} style={styles.week}>
          {week.map((day, place) =>
            day ? (
              <Day key={place} day={day} />
            ) : (
              <View key={place} style={styles.cell} />
            ),
          )}
        </View>
      ))}
    </Card>
  )
}

function Day({ day: { date, level, state, kept } }: { day: MonthDay }) {
  const { colors } = useTheme()
  const ahead = state === 'ahead'
  const label = [
    date,
    state === 'today' && 'aujourd’hui',
    !ahead && `${kept} ${kept > 1 ? 'faites' : 'faite'}`,
  ]
  return (
    <View
      accessible
      accessibilityLabel={label.filter(Boolean).join(', ')}
      style={[
        styles.cell,
        !ahead && level === 0 && { backgroundColor: colors.muted },
        state === 'today' && [styles.today, { borderColor: colors.primary }],
      ]}
    >
      {!ahead && level > 0 ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.primary, opacity: STRENGTH[level] },
          ]}
        />
      ) : null}
      <Text
        variant="caption"
        tone={ahead || level === 0 ? 'muted' : 'default'}
        style={[
          ahead && styles.ahead,
          state === 'today' && styles.strong,
          !ahead && level === 3 && { color: colors.primaryForeground },
        ]}
      >
        {date}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: space.md,
  },
  week: { flexDirection: 'row', gap: space.xs },
  letter: { flex: 1, textAlign: 'center' },
  cell: {
    flex: 1,
    minHeight: CELL,
    borderRadius: space.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  today: { borderWidth: 2 },
  ahead: { opacity: 0.6 },
  strong: { fontWeight: '700' },
})
