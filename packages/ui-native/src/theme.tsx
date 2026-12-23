import { colors } from '@temply/tokens'
import type { NativeColors } from '@temply/tokens'
import { createContext, useContext, useEffect } from 'react'
import type { ReactNode } from 'react'
import { Appearance, useColorScheme } from 'react-native'

export { TOUCH_TARGET, corner, space } from '@temply/tokens'

export type ThemeMode = 'light' | 'dark' | 'auto'

export interface Theme {
  scheme: 'light' | 'dark'
  colors: NativeColors
}

const themes = {
  light: { scheme: 'light', colors: colors.light },
  dark: { scheme: 'dark', colors: colors.dark },
} satisfies Record<string, Theme>

const ThemeContext = createContext<Theme>(themes.light)

export function ThemeProvider({
  mode,
  children,
}: {
  mode: ThemeMode
  children: ReactNode
}) {
  const system = useColorScheme()
  const scheme = mode === 'auto' ? (system === 'dark' ? 'dark' : 'light') : mode

  // The system's own parts (tab bar, alerts, keyboard) follow the choice too.
  useEffect(() => {
    Appearance.setColorScheme(mode === 'auto' ? 'unspecified' : mode)
  }, [mode])

  return <ThemeContext value={themes[scheme]}>{children}</ThemeContext>
}

export function useTheme(): Theme {
  return useContext(ThemeContext)
}
