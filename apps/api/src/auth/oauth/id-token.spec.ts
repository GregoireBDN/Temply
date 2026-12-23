import { verify } from 'node:crypto'
import { beforeEach, describe, expect, it } from 'vitest'
import { env } from '#/config/env'
import { ACCOUNT_KEY, FakeProvider, idToken, providers } from './fake-provider'
import { IdTokenVerifier } from './id-token'
import { oauthProvidersFromEnv } from './providers'

const valid = {
  iss: 'https://accounts.google.com',
  aud: 'google-web',
  sub: 'person',
  nonce: 'nonce',
  email: 'ada@gmail.com',
  email_verified: true,
}
const expected = {
  provider: providers.google,
  clientIds: ['google-web'],
  nonce: 'nonce',
}

describe('IdTokenVerifier', () => {
  let verifier: IdTokenVerifier

  beforeEach(() => {
    verifier = new IdTokenVerifier(new FakeProvider().fetch)
  })

  const check = (token: string) => verifier.verify(token, expected)

  it('reads who signed in', async () => {
    await expect(check(idToken(valid))).resolves.toEqual({
      provider: 'google',
      subject: 'person',
      email: 'ada@gmail.com',
      emailVerified: true,
      ownsMailbox: true,
      name: null,
    })
  })

  const now = Math.floor(Date.now() / 1000)
  it.each([
    ['issuer', { iss: 'https://evil.test' }],
    ['audience', { aud: 'another-app' }],
    ['audience', { aud: ['google-web', 'another-app'] }],
    ['expired', { exp: now - 3600 }],
    ['issued in the future', { iat: now + 3600 }],
    ['nonce', { nonce: 'another-sign-in' }],
    ['nonce', { nonce: undefined }],
    ['subject', { sub: '' }],
  ])('refuses a wrong %s: %o', async (reason, change) => {
    await expect(check(idToken({ ...valid, ...change }))).rejects.toMatchObject(
      { reason },
    )
  })

  it('refuses a changed token, another algorithm or an unknown key', async () => {
    const [header, , signature] = idToken(valid).split('.')
    const claims = Buffer.from(
      JSON.stringify({ ...valid, sub: 'someone', exp: now + 300 }),
    ).toString('base64url')
    await expect(
      check(`${header}.${claims}.${signature}`),
    ).rejects.toMatchObject({ reason: 'signature' })
    await expect(check(idToken(valid, { alg: 'none' }))).rejects.toMatchObject({
      reason: 'algorithm',
    })
    await expect(check(idToken(valid, { kid: 'old' }))).rejects.toMatchObject({
      reason: 'unknown key',
    })
    await expect(check('not a token')).rejects.toMatchObject({
      reason: 'malformed',
    })
  })

  it('trusts a mailbox only when Google runs it', async () => {
    const other = { ...valid, email: 'ada@example.com' }
    await expect(check(idToken(other))).resolves.toMatchObject({
      emailVerified: true,
      ownsMailbox: false,
    })
    await expect(
      check(idToken({ ...other, hd: 'example.com' })),
    ).resolves.toMatchObject({ ownsMailbox: true })
    await expect(
      check(idToken({ ...valid, email_verified: false })),
    ).resolves.toMatchObject({ emailVerified: false, ownsMailbox: false })
  })
})

describe('Providers', () => {
  it('signs the secret Apple asks for with the key of the .env file', () => {
    const secret = providers.apple.web?.clientSecret() ?? ''
    const [header, claims, signature] = secret.split('.')
    expect(
      verify(
        'sha256',
        Buffer.from(`${header}.${claims}`),
        { key: ACCOUNT_KEY, dsaEncoding: 'ieee-p1363' },
        Buffer.from(signature, 'base64url'),
      ),
    ).toBe(true)
    expect(
      JSON.parse(Buffer.from(claims, 'base64url').toString()),
    ).toMatchObject({
      iss: 'TEAM',
      sub: 'apple-web',
      aud: 'https://appleid.apple.com',
    })
  })

  it('accepts Expo Go in development only', () => {
    const ids = (isProduction: boolean) =>
      oauthProvidersFromEnv({ ...env, isProduction }).apple.nativeClientIds
    expect(ids(false)).toContain('host.exp.Exponent')
    expect(ids(true)).not.toContain('host.exp.Exponent')
  })
})
