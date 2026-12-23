import { signInAsync } from 'expo-apple-authentication'
import { digestStringAsync, randomUUID } from 'expo-crypto'
import { askApple } from './apple'

jest.mock('./api', () => ({ nativeProviders: jest.fn() }))
jest.mock('expo-apple-authentication', () => ({
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
  isAvailableAsync: jest.fn(),
  signInAsync: jest.fn(),
}))
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: jest.fn(),
  randomUUID: jest.fn(),
}))

const sheet = jest.mocked(signInAsync)

beforeEach(() => {
  jest.mocked(randomUUID).mockReturnValue('the-nonce')
  jest.mocked(digestStringAsync).mockResolvedValue('its-hash')
})

it('gives Apple the hash of the nonce, and the server the nonce', async () => {
  sheet.mockResolvedValue({
    identityToken: 'token',
    fullName: { givenName: 'Ada', familyName: 'Lovelace' },
  } as never)

  await expect(askApple()).resolves.toEqual({
    provider: 'apple',
    idToken: 'token',
    nonce: 'the-nonce',
    name: 'Ada Lovelace',
  })
  expect(sheet).toHaveBeenCalledWith(
    expect.objectContaining({ nonce: 'its-hash' }),
  )
})

it('says nothing when the person closes the sheet, and fails otherwise', async () => {
  sheet.mockRejectedValueOnce(
    Object.assign(new Error('closed'), { code: 'ERR_REQUEST_CANCELED' }),
  )
  await expect(askApple()).resolves.toBeNull()

  sheet.mockRejectedValueOnce(new Error('broken'))
  await expect(askApple()).rejects.toThrow('broken')
})
