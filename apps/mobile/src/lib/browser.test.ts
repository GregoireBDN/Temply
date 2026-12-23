import { createHash } from 'node:crypto'
import type { HandoffDto } from '@temply/api-client'
import { openAuthSessionAsync } from 'expo-web-browser'
import { askBrowser } from './browser'

const mockHash = (text: string, encoding: 'base64' | 'base64url') =>
  createHash('sha256').update(text).digest(encoding)

jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }))
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { scheme: 'temply' } },
}))
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  CryptoEncoding: { BASE64: 'base64' },
  randomUUID: () => '7d6f1d0e-0000-4000-8000-000000000000',
  digestStringAsync: async (_: string, text: string) =>
    mockHash(text, 'base64'),
}))

const browser = jest.mocked(openAuthSessionAsync)
const comesBackWith = (query: string) =>
  browser.mockResolvedValueOnce({
    type: 'success',
    url: `temply://signed-in?${query}`,
  } as never)

it('gives the browser the hash of the secret, and keeps the secret', async () => {
  comesBackWith('code=abc')
  const handoff = (await askBrowser('google')) as HandoffDto
  expect(handoff.code).toBe('abc')

  const [url, back] = browser.mock.calls[0]
  const hash = mockHash(handoff.verifier, 'base64url')
  expect(url).toMatch(new RegExp(`/api/auth/google\\?app=${hash}$`))
  expect(url).not.toContain(handoff.verifier)
  expect(back).toBe('temply://signed-in')
})

it('says nothing when the person gives up, and explains a refusal', async () => {
  browser.mockResolvedValueOnce({ type: 'cancel' } as never)
  await expect(askBrowser('passkey')).resolves.toBeNull()
  comesBackWith('error=cancelled')
  await expect(askBrowser('google')).resolves.toBeNull()
  comesBackWith('error=email_taken')
  await expect(askBrowser('google')).resolves.toEqual({
    refusal: 'Vous avez déjà un compte. Entrez votre mot de passe.',
  })
})
