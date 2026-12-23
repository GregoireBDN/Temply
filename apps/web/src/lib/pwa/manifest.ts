import { colors } from '@temply/tokens'

export const APP_NAME = 'Temply'

const icon = (file: string, size: number, purpose: 'any' | 'maskable') => ({
  src: `/icons/${file}`,
  sizes: `${size}x${size}`,
  type: 'image/png',
  purpose,
})

/** What the phone reads to install the app. */
export const manifest = {
  id: '/',
  name: APP_NAME,
  short_name: APP_NAME,
  lang: 'fr',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  theme_color: colors.light.background,
  background_color: colors.light.background,
  icons: [
    icon('icon-192.png', 192, 'any'),
    icon('icon-512.png', 512, 'any'),
    icon('icon-maskable-512.png', 512, 'maskable'),
  ],
}
