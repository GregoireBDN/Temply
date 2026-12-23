import { colors, radius } from '@temply/tokens'
import type { NativeColors } from '@temply/tokens'
import { createContext, useContext, useEffect } from 'react'
import type { ReactNode } from 'react'
import { Appearance, useColorScheme } from 'react-native'

export type ThemeMode = 'light' | 'dark' | 'auto'

export interface Theme {
  scheme: 'light' | 'dark'
  colors: NativeColors
}

/** Distances between things, in points. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 40 } as const

export const corner = { control: radius, card: radius * 1.5 } as const

/** The smallest height a finger hits without missing (Apple: 44 points). */
export const TOUCH_TARGET = 44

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
