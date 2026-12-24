import { useRef, useState } from 'react'
import type { ComponentRef, ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { haptics } from '../haptics'
import { space, useTheme } from '../theme'
import { Text } from './text'

const ACTION_WIDTH = 104

export interface SwipeRowProps {
  children: ReactNode
  /** The word that appears under the row: « Effacer ». */
  action: string
  onAction: () => void
  /** The whole sentence, for VoiceOver and TalkBack: « Effacer Courses ». */
  actionLabel?: string
}

/**
 * A row that slides to the left to show what can be done with it. The slide is
 * the system's own scroll: it follows the finger and never fights the list.
 * VoiceOver and TalkBack reach the action after the row, without the gesture.
 */
export function SwipeRow({
  children,
  action,
  onAction,
  actionLabel = action,
}: SwipeRowProps) {
  const { colors } = useTheme()
  const [width, setWidth] = useState(0)
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null)

  function act() {
    haptics.warning()
    scroll.current?.scrollTo({ x: 0, animated: true })
    onAction()
  }

  return (
    <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <ScrollView
        ref={scroll}
        horizontal
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        snapToOffsets={[0, ACTION_WIDTH]}
        snapToEnd={false}
        decelerationRate="fast"
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ width }}>{children}</View>
        <Pressable
          onPress={act}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={[styles.action, { backgroundColor: colors.destructive }]}
        >
          <Text
            variant="label"
            numberOfLines={1}
            style={{ color: colors.destructiveForeground }}
          >
            {action}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  action: {
    width: ACTION_WIDTH,
    paddingHorizontal: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
