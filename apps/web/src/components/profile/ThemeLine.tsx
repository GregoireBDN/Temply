import { profileControllerUpdate } from '@temply/api-client'
import { Line, Segmented } from '@temply/ui'
import { toast } from 'sonner'
import { useTheme } from '#/lib/use-theme'
import type { ThemeMode } from '#/lib/use-theme'

const THEMES = [
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
  { value: 'auto', label: 'Auto' },
] as const

/** Light or dark, on every device of the account. */
export function ThemeLine({ onSaved }: { onSaved: () => Promise<void> }) {
  const { mode, setThemeMode } = useTheme()

  async function choose(theme: ThemeMode) {
    setThemeMode(theme)
    const { error } = await profileControllerUpdate({
      body: { theme },
      throwOnError: false,
    })
    if (error) toast.error('Le thème n’a pas été enregistré')
    else await onSaved()
  }

  return (
    <Line label="Apparence">
      <Segmented
        label="Thème"
        value={mode}
        options={THEMES}
        onChange={choose}
      />
    </Line>
  )
}
