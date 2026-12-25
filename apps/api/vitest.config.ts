import { defineConfig } from 'vitest/config'
import { resolveTestDatabaseUrl } from './vitest.test-database'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // A dedicated `_test` database, never the app's (vitest.test-database.ts).
    globalSetup: ['./vitest.test-database.ts'],
    // Hashing passwords is slow by design, more so on a busy CI.
    testTimeout: 20_000,
    env: { DATABASE_URL: resolveTestDatabaseUrl() },
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/**/*.module.ts', 'src/main.ts'],
    },
  },
})
