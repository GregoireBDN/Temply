import type { KindSettingDto } from '@temply/api-client'
import { Line, Switch } from '@temply/ui'

const CHANNELS = [
  { key: 'push', label: 'Appareils' },
  { key: 'email', label: 'Email' },
] as const

/** Where each kind of notification goes. */
export function KindLines({
  kinds,
  onChange,
}: {
  kinds: KindSettingDto[]
  onChange: (kind: KindSettingDto) => void
}) {
  return kinds.map((setting) => (
    <Line key={setting.kind} label={setting.label}>
      <div className="flex flex-wrap gap-x-8">
        {CHANNELS.map(({ key, label }) => (
          <label key={key} className="flex min-h-[44px] items-center gap-3">
            <Switch
              aria-label={`${setting.label} : ${label}`}
              checked={setting[key]}
              disabled={key === 'email' && setting.emailLocked}
              onCheckedChange={(on) => onChange({ ...setting, [key]: on })}
            />
            {label}
          </label>
        ))}
      </div>
    </Line>
  ))
}
