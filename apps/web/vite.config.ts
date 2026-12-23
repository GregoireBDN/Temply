import path from 'node:path'
import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

const config = defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: [
      { find: /^@\//, replacement: path.resolve(import.meta.dirname, 'src') + '/' },
      { find: /^#\//, replacement: path.resolve(import.meta.dirname, 'src') + '/' },
      // Its Node entry loses its exports once bundled: every page answered 500.
      { find: /^tslib$/, replacement: 'tslib/tslib.es6.mjs' },
    ],
  },
  // Bundle PostHog into the SSR build rather than externalising it, so the
  // provider resolves correctly during server rendering.
  ssr: {
    noExternal: ['@posthog/react', 'posthog-js'],
  },
  plugins: [
    devtools(),
    nitro(),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
})

export default config
