import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker'
import { useState } from 'react'
import { Platform } from 'react-native'
import { haptics } from '../haptics'
import { useTheme } from '../theme'
import { ListRow } from './list'

const HOUR = 60

/** A winter day, the same all year: no clock change can skip an hour. */
const toDate = (minute: number) =>
  new Date(2001, 0, 1, Math.floor(minute / HOUR), minute % HOUR)
const toMinute = (date: Date) => date.getHours() * HOUR + date.getMinutes()
const toTime = (minute: number) =>
  [Math.floor(minute / HOUR), minute % HOUR]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')

export interface TimeRowProps {
  label: string
  /** Minutes after midnight. */
  minute: number
  /** Called once the time is chosen, and only when it changed. */
  onChange: (minute: number) => void
}

/** A row of a `List` whose time is chosen with the system's own picker. */
export function TimeRow(props: TimeRowProps) {
  return Platform.OS === 'ios' ? (
    <IosTimeRow {...props} />
  ) : (
    <AndroidTimeRow {...props} />
  )
}

function IosTimeRow({ label, minute, onChange }: TimeRowProps) {
  const { scheme, colors } = useTheme()
  // The wheel reports every stop: the choice is made when the picker closes.
  const [turning, setTurning] = useState<number>()
  return (
    <ListRow
      label={label}
      trailing={
        <DateTimePicker
          accessibilityLabel={label}
          mode="time"
          display="compact"
          locale="fr-FR"
          themeVariant={scheme}
          accentColor={colors.primary}
          value={toDate(turning ?? minute)}
          onValueChange={(_, date) => setTurning(toMinute(date))}
          onDismiss={() => {
            setTurning(undefined)
            if (turning !== undefined && turning !== minute) onChange(turning)
          }}
        />
      }
    />
  )
}

function AndroidTimeRow({ label, minute, onChange }: TimeRowProps) {
  const open = () =>
    DateTimePickerAndroid.open({
      mode: 'time',
      is24Hour: true,
      value: toDate(minute),
      onValueChange: (_, date) => {
        const chosen = toMinute(date)
        if (chosen === minute) return
        haptics.select()
        onChange(chosen)
      },
    })
  return <ListRow label={label} value={toTime(minute)} onPress={open} />
}
