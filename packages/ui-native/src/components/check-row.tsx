import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { haptics } from '../haptics'
import { TOUCH_TARGET, space, useTheme } from '../theme'
import { PressableScale } from './pressable-scale'
import { Text } from './text'

const RING = 24

export interface CheckRowProps {
  label: string
  /** A few words under it: a date. */
  note?: string
  /** Beside the note, without words: VoiceOver and TalkBack skip it. */
  drawing?: ReactNode
  /** Set for what comes back every day: ticked, its words stay as they are. */
  repeats?: boolean
  checked: boolean
  onChange: (checked: boolean) => void
  /** A tap on the words then opens the row, and only the circle ticks it. */
  onOpen?: () => void
}

/** A row that a tap ticks off. */
export function CheckRow({
  label,
  note,
  drawing,
  repeats = false,
  checked,
  onChange,
  onOpen,
}: CheckRowProps) {
  const name = note ? `${label}, ${note}` : label
  const tick = {
    accessibilityRole: 'checkbox',
    accessibilityLabel: name,
    accessibilityState: { checked },
    onPress: () => {
      haptics.select()
      onChange(!checked)
    },
  } as const
  const words = (
    <Words
      label={label}
      note={note}
      drawing={drawing}
      crossed={checked && !repeats}
    />
  )
  if (!onOpen)
    return (
      <PressableScale {...tick} style={[styles.row, styles.whole]}>
        <Ring checked={checked} />
        {words}
      </PressableScale>
    )
  return (
    <View style={styles.row}>
      <PressableScale {...tick} style={styles.circle}>
        <Ring checked={checked} />
      </PressableScale>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`Ouvrir ${name}`}
        onPress={() => {
          haptics.press()
          onOpen()
        }}
        style={styles.open}
      >
        {words}
      </PressableScale>
    </View>
  )
}

function Ring({ checked }: { checked: boolean }) {
  const { colors } = useTheme()
  return (
    <View
      style={[
        styles.ring,
        { borderColor: checked ? colors.primary : colors.mutedForeground },
        checked && { backgroundColor: colors.primary },
      ]}
    >
      {checked ? (
        <View
          style={[styles.tick, { borderColor: colors.primaryForeground }]}
        />
      ) : null}
    </View>
  )
}

function Words({
  label,
  note,
  drawing,
  crossed,
}: Pick<CheckRowProps, 'label' | 'note' | 'drawing'> & { crossed: boolean }) {
  return (
    <View style={styles.words}>
      <Text
        tone={crossed ? 'muted' : 'default'}
        style={crossed && styles.done}
        numberOfLines={3}
      >
        {label}
      </Text>
      {note || drawing ? (
        <View style={styles.under}>
          {drawing}
          {note ? (
            <Text variant="caption" tone="muted">
              {note}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    minHeight: TOUCH_TARGET + space.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  whole: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    gap: space.md,
  },
  circle: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingLeft: space.lg,
    paddingRight: space.md,
  },
  open: {
    flex: 1,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.md,
    paddingRight: space.lg,
  },
  ring: {
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: {
    width: 6,
    height: 11,
    marginTop: -3,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: '45deg' }],
  },
  words: { flex: 1, gap: space.xs / 2 },
  under: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.sm,
  },
  done: { textDecorationLine: 'line-through' },
})
