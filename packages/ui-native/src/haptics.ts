import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

/**
 * Every vibration of the app, named by what it means. The components call it;
 * a screen never does, and never imports `expo-haptics`.
 *
 * A vibration answers a gesture. Nothing vibrates on scroll, on display or
 * when data arrives by itself.
 *
 * iOS plays nothing in low power mode or when the user turned haptics off in
 * the system settings. The simulator plays nothing either: test on a phone.
 */
type Feedback = 'select' | 'press' | 'success' | 'warning' | 'error'

const { AndroidHaptics, ImpactFeedbackStyle, NotificationFeedbackType } =
  Haptics

const ios: Record<Feedback, () => Promise<void>> = {
  select: () => Haptics.selectionAsync(),
  press: () => Haptics.impactAsync(ImpactFeedbackStyle.Light),
  success: () => Haptics.notificationAsync(NotificationFeedbackType.Success),
  warning: () => Haptics.notificationAsync(NotificationFeedbackType.Warning),
  error: () => Haptics.notificationAsync(NotificationFeedbackType.Error),
}

/** Android's own effects: they follow the system setting, without permission. */
const android: Record<Feedback, Haptics.AndroidHaptics> = {
  select: AndroidHaptics.Segment_Tick,
  press: AndroidHaptics.Virtual_Key,
  success: AndroidHaptics.Confirm,
  warning: AndroidHaptics.Long_Press,
  error: AndroidHaptics.Reject,
}

let enabled = true

/** The user's « Vibrations » setting. */
export function setHapticsEnabled(value: boolean): void {
  enabled = value
}

function play(feedback: Feedback): void {
  if (!enabled) return
  const played =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(android[feedback])
      : ios[feedback]()
  // A phone without a vibration motor must not break the button.
  played.catch(() => undefined)
}

export const haptics = {
  /** A choice among several: a tab, a segment, a date. */
  select: () => play('select'),
  /** A button pressed. */
  press: () => play('press'),
  /** What the user asked for is done. */
  success: () => play('success'),
  /** Before a step that cannot be undone. */
  warning: () => play('warning'),
  /** What the user asked for failed. */
  error: () => play('error'),
}
