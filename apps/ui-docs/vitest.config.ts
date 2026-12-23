import { defineConfig } from 'vitest/config'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const dir = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [
          // Same CSS as `storybook dev` (vite.config.ts), so play checks
          // that read computed styles (contrast, layout) see the real tokens.
          tailwindcss(),
          storybookTest({
            configDir: resolve(dir, '.storybook'),
          }),
        ],
        test: {
          name: 'storybook',
          browser: {
            enabled: true,
            headless: true,
            // On CI (GitHub's runners) use the Google Chrome they ship, so
            // no browser download or workflow step is needed. Locally,
            // Playwright's Chromium: `pnpm --filter @temply/ui-docs exec
            // playwright install chromium` once.
            provider: playwright({
              ...(process.env.CI
                ? { launchOptions: { channel: 'chrome' } }
                : {}),
            }),
            instances: [{ browser: 'chromium' }],
          },
          setupFiles: [resolve(dir, '.storybook/vitest.setup.ts')],
        },
      },
    ],
  },
})
