import { APP_NAME } from './manifest'
import { startupImages } from './startup-images'

/** What the page's head says about the installed app. */
export const pwaMeta = [
  { name: 'application-name', content: APP_NAME },
  { name: 'apple-mobile-web-app-title', content: APP_NAME },
  { name: 'apple-mobile-web-app-capable', content: 'yes' },
]

export const pwaLinks = [
  { rel: 'manifest', href: '/manifest.json' },
  { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' },
  ...startupImages.map(({ file, media }) => ({
    rel: 'apple-touch-startup-image',
    href: `/splash/${file}`,
    media,
  })),
]
