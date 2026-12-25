import {
  Button,
  EmptyState,
  Screen,
  ThemeProvider,
  useTheme,
} from '@temply/ui-native'
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationTheme,
  Stack,
} from 'expo-router'
import type { ReactNode } from 'react'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { useSheetOptions } from '@/components/sheet-options'
import { SessionProvider, useSession } from '@/lib/session'
import { restoreVibrations } from '@/lib/vibrations'

void SplashScreen.preventAutoHideAsync()
restoreVibrations()

export default function RootLayout() {
  return (
    <SessionProvider>
      <App />
    </SessionProvider>
  )
}

function App() {
  const { status, user, reload } = useSession()

  useEffect(() => {
    if (status !== 'loading') void SplashScreen.hideAsync()
  }, [status])

  if (status === 'loading') return null

  return (
    <ThemeProvider mode={user?.theme ?? 'auto'}>
      <NavigationColors>
        <StatusBar style="auto" />
        {status === 'offline' ? (
          <Offline onRetry={reload} />
        ) : (
          <Screens signedIn={status === 'signed-in'} />
        )}
      </NavigationColors>
    </ThemeProvider>
  )
}

function Screens({ signedIn }: { signedIn: boolean }) {
  const sheet = useSheetOptions()
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
        <Stack.Screen name="identity" options={sheet} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  )
}

/** Headers and tab bars take the colours of the palette. */
function NavigationColors({ children }: { children: ReactNode }) {
  const { scheme, colors } = useTheme()
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme
  return (
    <NavigationTheme
      value={{
        ...base,
        colors: {
          ...base.colors,
          primary: colors.primary,
          background: colors.background,
          card: colors.background,
          text: colors.foreground,
          border: colors.border,
        },
      }}
    >
      {children}
    </NavigationTheme>
  )
}

function Offline({ onRetry }: { onRetry: () => Promise<void> }) {
  return (
    <Screen withoutHeader>
      <EmptyState
        title="Pas de connexion"
        description="Impossible de joindre le serveur. Vérifiez votre réseau, votre session est gardée."
        action={<Button onPress={onRetry}>Réessayer</Button>}
      />
    </Screen>
  )
}
