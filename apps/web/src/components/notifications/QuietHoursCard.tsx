import type { QuietHoursDto } from '@temply/api-client'
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Input,
  Switch,
} from '@temply/ui'

const HOUR = 60

const toTime = (minute: number) =>
  [Math.floor(minute / HOUR), minute % HOUR]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')

/** `null` for a time that is not complete. */
function toMinute(time: string): number | null {
  const [hours, minutes] = time.split(':').map(Number)
  const minute = hours * HOUR + minutes
  return Number.isInteger(minute) ? minute : null
}

const BOUNDS = [
  { key: 'startMinute', label: 'De' },
  { key: 'endMinute', label: 'À' },
] as const

/** Nothing is sent between these two times, on the clock of this device. */
export function QuietHoursCard({
  quietHours,
  onChange,
}: {
  quietHours: QuietHoursDto
  onChange: (quietHours: QuietHoursDto) => void
}) {
  const change = (next: Partial<QuietHoursDto>) =>
    onChange({
      ...quietHours,
      ...next,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    })

  return (
    <Card>
      <CardHeader>
        <CardTitle id="quiet-hours">Heures calmes</CardTitle>
        <CardAction className="self-center">
          <Switch
            aria-labelledby="quiet-hours"
            checked={quietHours.enabled}
            onCheckedChange={(enabled) => change({ enabled })}
          />
        </CardAction>
      </CardHeader>
      {quietHours.enabled ? (
        <CardContent className="grid grid-cols-2 gap-3">
          {BOUNDS.map(({ key, label }) => (
            <Field key={key}>
              <FieldLabel htmlFor={key}>{label}</FieldLabel>
              <Input
                // Starts again from what is saved, after a refusal too.
                key={quietHours[key]}
                id={key}
                type="time"
                // The clock icon would hide the time on a small phone.
                className="[&::-webkit-calendar-picker-indicator]:hidden"
                defaultValue={toTime(quietHours[key])}
                // Once chosen: a picker changes at every turn of its wheel.
                onBlur={({ target }) => {
                  const minute = toMinute(target.value)
                  if (minute === null) target.value = toTime(quietHours[key])
                  else if (minute !== quietHours[key]) change({ [key]: minute })
                }}
              />
            </Field>
          ))}
        </CardContent>
      ) : null}
    </Card>
  )
}
