import { Pressable, StyleSheet, View } from 'react-native'
import { haptics } from '../haptics'
import { TOUCH_TARGET, corner, space, useTheme } from '../theme'
import { Text } from './text'

export interface SegmentedProps<T extends string> {
  /** Read by VoiceOver and TalkBack: what the choice is about. */
  label: string
  /** `count` says how many there are behind each choice. */
  options: readonly { value: T; label: string; count?: number }[]
  value: T
  onChange: (value: T) => void
}

/** One choice among two to four short labels. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  const { colors, scheme } = useTheme()
  // The chosen segment stands out by being lighter than the track.
  const raised = scheme === 'dark' ? colors.input : colors.card
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.track, { backgroundColor: colors.muted }]}
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={
              option.count === undefined
                ? option.label
                : `${option.label}, ${option.count}`
            }
            accessibilityState={{ checked: selected }}
            onPress={() => {
              if (selected) return
              haptics.select()
              onChange(option.value)
            }}
            style={[styles.segment, selected && { backgroundColor: raised }]}
          >
            <Text
              variant="label"
              tone={selected ? 'default' : 'muted'}
              numberOfLines={1}
            >
              {option.label}
              {option.count === undefined ? null : (
                <Text
                  variant="label"
                  style={{
                    color: selected ? colors.primary : colors.mutedForeground,
                  }}
                >
                  {`  ${option.count}`}
                </Text>
              )}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: space.xs / 2,
    borderRadius: corner.control,
  },
  segment: {
    flex: 1,
    minHeight: TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: corner.control - space.xs / 2,
  },
})
