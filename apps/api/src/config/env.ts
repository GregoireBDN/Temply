import { randomBytes } from 'node:crypto'
import { z } from 'zod'

/**
 * Validated environment configuration, parsed once at module load.
 *
 * A single Zod schema describes every variable the API reads. It is validated
 * against `process.env` at boot: any missing or invalid variable crashes the
 * process with an explicit message instead of failing obscurely later. Import
 * `env` from here instead of touching `process.env` directly.
 */

const isProduction = process.env['NODE_ENV'] === 'production'

/** Dev/test fallback matching the docker-compose Postgres service. */
const DEV_DATABASE_URL = 'postgres://user:password@localhost:5432/temply'

/**
 * Required in production (a missing value crashes the boot); outside production
 * it falls back to a sane local default so the app runs without a fully
 * populated `.env`.
 */
const requiredInProduction = (name: string, devDefault: string) =>
  isProduction
    ? z
        .string({ error: `${name} is required when NODE_ENV=production` })
        .min(1, `${name} is required when NODE_ENV=production`)
    : z.string().min(1).default(devDefault)

const idList = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
  )

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  /** All interfaces: a phone on the same network, or the web container, can reach it. */
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.url().default('http://localhost:3000'),

  /** `scheme` of the mobile app (`apps/mobile/app.json`): its links back. */
  APP_SCHEME: z.string().min(1).default('temply'),

  /**
   * Whose `X-Forwarded-For` is believed: the web server, and a reverse proxy in
   * front of it. Addresses, ranges, or the names of the private networks.
   */
  TRUSTED_PROXIES: z.string().default('loopback,linklocal,uniquelocal'),

  DATABASE_URL: requiredInProduction('DATABASE_URL', DEV_DATABASE_URL),

  /**
   * Secret used to sign auth JWTs. Required in production: booting without it
   * would otherwise sign tokens with a known value, making them forgeable.
   * Outside production we generate an ephemeral per-boot secret (below) so local
   * dev works without a configured secret while never exposing a fixed default.
   */
  JWT_SECRET: isProduction
    ? z
        .string({ error: 'JWT_SECRET is required when NODE_ENV=production' })
        .min(1, 'JWT_SECRET is required when NODE_ENV=production')
    : z.string().min(1).optional(),

  /**
   * OAuth credentials are optional — an instance may run without OAuth
   * configured. They default to empty strings so consumers receive a `string`
   * (no non-null assertions); hitting an OAuth route without credentials fails
   * at the provider, exactly as before.
   */
  GOOGLE_CLIENT_ID: z.string().default(''),
  GOOGLE_CLIENT_SECRET: z.string().default(''),
  /** Client ids of the mobile apps, separated by commas. */
  GOOGLE_NATIVE_CLIENT_IDS: idList,
  APPLE_CLIENT_ID: z.string().default(''),
  APPLE_TEAM_ID: z.string().default(''),
  APPLE_KEY_ID: z.string().default(''),
  APPLE_PRIVATE_KEY: z.string().default(''),
  /** Bundle identifiers of the iOS apps, separated by commas. */
  APPLE_NATIVE_CLIENT_IDS: idList,

  /**
   * Offers one account shared by every visitor, without a password. For the
   * previews and the staging; `deploy/deploy.sh` turns it off in production.
   */
  DEMO_ACCOUNT: z
    .string()
    .optional()
    .transform((value) => value === 'true'),

  // SMTP — dev defaults target the Mailpit container.
  SMTP_HOST: z.string().min(1).default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  // Env values are strings; only the literal "true" enables TLS.
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().default('noreply@temply.app'),

  /**
   * PostHog server-side analytics/error-tracking. Optional: an empty key
   * disables capture entirely (the AnalyticsService becomes a no-op), so the
   * app runs locally without a PostHog project configured.
   */
  POSTHOG_KEY: z.string().default(''),
  POSTHOG_HOST: z.url().default('https://us.i.posthog.com'),
})

function loadEnv() {
  // `KEY=` in an `.env` file or a compose file means « not set ».
  const values = Object.entries(process.env).filter(([, value]) => value !== '')
  const parsed = envSchema.safeParse(Object.fromEntries(values))

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Invalid environment configuration:\n${issues}`)
  }

  return {
    ...parsed.data,
    JWT_SECRET: parsed.data.JWT_SECRET ?? randomBytes(32).toString('hex'),
    isProduction,
  }
}

export const env = loadEnv()
export type Env = typeof env
