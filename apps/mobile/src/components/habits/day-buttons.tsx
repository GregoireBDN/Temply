import {
  PressableScale,
  TOUCH_TARGET,
  Text,
  haptics,
  space,
  useTheme,
} from '@temply/ui-native'
import { StyleSheet, View } from 'react-native'

const DAYS = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
]

/** The week of a habit, to tick a day that was forgotten. */
export function DayButtons({
  week,
  today,
  onTick,
}: {
  week: boolean[]
  today: number
  onTick: (day: number, kept: boolean) => void
}) {
  const { colors } = useTheme()
  return (
    <View style={styles.days}>
      {DAYS.map((day, i) => {
        const kept = week[i] ?? false
        return (
          <PressableScale
            key={day}
            accessibilityRole="checkbox"
            accessibilityLabel={day}
            accessibilityState={{ checked: kept, disabled: i > today }}
            disabled={i > today}
            onPress={() => {
              haptics.select()
              onTick(i, !kept)
            }}
            style={[
              styles.day,
              { backgroundColor: kept ? colors.primary : colors.muted },
              i > today && styles.ahead,
            ]}
          >
            <Text
              variant="label"
              style={{
                color: kept ? colors.primaryForeground : colors.foreground,
              }}
            >
              {day[0]}
            </Text>
          </PressableScale>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  days: { flexDirection: 'row', gap: space.xs },
  day: {
    flex: 1,
    height: TOUCH_TARGET + space.xs,
    borderRadius: space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ahead: { opacity: 0.4 },
})
