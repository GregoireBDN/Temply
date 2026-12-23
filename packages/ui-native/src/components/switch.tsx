import { Platform, Switch as NativeSwitch } from 'react-native'
import { haptics } from '../haptics'
import { useTheme } from '../theme'

export interface SwitchProps {
  /** Read by VoiceOver and TalkBack: the row's label. */
  label: string
  value: boolean
  onValueChange: (value: boolean) => void
}

export function Switch({ label, value, onValueChange }: SwitchProps) {
  const { colors } = useTheme()
  return (
    <NativeSwitch
      accessibilityLabel={label}
      value={value}
      trackColor={{ true: colors.primary }}
      onValueChange={(next) => {
        // The iOS switch already vibrates by itself.
        if (Platform.OS !== 'ios') haptics.select()
        onValueChange(next)
      }}
    />
  )
}
