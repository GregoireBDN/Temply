import type { KindSettingDto } from '@temply/api-client'
import { Card, CardContent, Switch } from '@temply/ui'
import { KIND_LABELS } from './kinds'

const CHANNELS = [
  { key: 'push', label: 'Appareils' },
  { key: 'email', label: 'Email' },
] as const

/** Where each kind of notification goes. */
export function KindsCard({
  kinds,
  onChange,
}: {
  kinds: KindSettingDto[]
  onChange: (kind: KindSettingDto) => void
}) {
  return (
    <Card>
      <CardContent>
        <ul className="divide-border divide-y">
          {kinds.map((setting) => (
            <li
              key={setting.kind}
              className="flex flex-wrap items-center gap-x-6 py-3 first:pt-0 last:pb-0"
            >
              <span className="w-full text-base font-medium sm:w-auto sm:flex-1">
                {KIND_LABELS[setting.kind]}
              </span>
              {CHANNELS.map(({ key, label }) => (
                <label
                  key={key}
                  className="text-muted-foreground flex min-h-11 items-center gap-2"
                >
                  <Switch
                    aria-label={`${KIND_LABELS[setting.kind]} : ${label}`}
                    checked={setting[key]}
                    disabled={key === 'email' && setting.emailLocked}
                    onCheckedChange={(on) =>
                      onChange({ ...setting, [key]: on })
                    }
                  />
                  {label}
                </label>
              ))}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
