import { Button, Notice, Text, space, useTheme } from '@temply/ui-native'
import { StatusBar } from 'expo-status-bar'
import type { ReactNode } from 'react'
import { Keyboard, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BandLink } from './band-link'
import { Wordmark } from './wordmark'

/** The room a title and its hint take, kept while the server answers. */
export const BAND_HEIGHT = 112

/**
 * A sign-in screen: full-width bands, one per way in, in the colours of the
 * logo's copies. The last one, where one types, takes the room that is left.
 */
export function BandScreen({
  withoutHeader = false,
  children,
}: {
  /** The first screen, which shows the app's name instead. */
  withoutHeader?: boolean
  children: ReactNode
}) {
  const { colors, bands } = useTheme()
  const { top } = useSafeAreaInsets()
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      alwaysBounceVertical={false}
      style={{ backgroundColor: bands.back }}
      contentContainerStyle={styles.screen}
    >
      {withoutHeader ? (
        <View
          style={[
            styles.name,
            { backgroundColor: colors.background, paddingTop: top + space.md },
          ]}
        >
          <Wordmark />
        </View>
      ) : null}
      {children}
    </ScrollView>
  )
}

/** The name of the screen, which goes on from the header when there is one. */
export function TitleBand({
  title,
  withoutHeader = false,
}: {
  title: string
  withoutHeader?: boolean
}) {
  const { colors, bands } = useTheme()
  return (
    <View
      style={[
        withoutHeader ? styles.tall : styles.title,
        { backgroundColor: bands.front },
      ]}
    >
      {withoutHeader ? null : <StatusBar style={bands.statusBar} />}
      <Text
        variant="title"
        accessibilityRole="header"
        style={{ color: colors.primaryForeground }}
      >
        {title}
      </Text>
    </View>
  )
}

interface FormBandProps {
  /** Only next to other ways in: otherwise `TitleBand` says it. */
  title?: string
  aside?: ReactNode
  children: ReactNode
  submit: string
  onSubmit: () => Promise<boolean>
  /** What went wrong: last, so that nothing above it moves. */
  message?: string | undefined
  /** What went well, when the screen stays. */
  success?: string | undefined
  link?: { label: string; onPress: () => void | Promise<boolean> }
}

/** The band where one types. */
export function FormBand({
  title,
  aside,
  children,
  submit,
  onSubmit,
  message,
  success,
  link,
}: FormBandProps) {
  const { bands } = useTheme()
  const { bottom } = useSafeAreaInsets()
  return (
    <View
      style={[
        styles.form,
        { backgroundColor: bands.back, paddingBottom: bottom + space.lg },
      ]}
    >
      {title ? (
        <View style={styles.heading}>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          {aside}
        </View>
      ) : null}
      {children}
      <Button
        variant="ink"
        onPress={() => {
          // The message is under the button, where the keyboard was.
          Keyboard.dismiss()
          return onSubmit()
        }}
      >
        {submit}
      </Button>
      {link ? <BandLink onPress={link.onPress}>{link.label}</BandLink> : null}
      {message ? <Notice tone="error">{message}</Notice> : null}
      {success ? <Notice tone="success">{success}</Notice> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1 },
  name: { paddingHorizontal: space.lg, paddingBottom: space.lg },
  title: {
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    paddingBottom: space.xl,
  },
  tall: {
    minHeight: BAND_HEIGHT,
    justifyContent: 'center',
    padding: space.lg,
  },
  form: { flexGrow: 1, padding: space.lg, gap: space.sm },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: space.lg,
  },
})
