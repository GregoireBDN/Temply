import { fireEvent, render, screen } from '@testing-library/react-native'
import { otherWays } from '@/lib/api'
import { appleSheetAvailable } from '@/lib/apple'
import { askBrowser } from '@/lib/browser'
import { OtherWays } from './other-ways'

const mockFinish = jest.fn()
jest.mock('@/lib/api', () => ({ otherWays: jest.fn() }))
jest.mock('@/lib/apple', () => ({ appleSheetAvailable: jest.fn() }))
jest.mock('@/lib/browser', () => ({ askBrowser: jest.fn() }))
jest.mock('@/lib/session', () => ({
  useSession: () => ({ finishInBrowser: mockFinish }),
}))
jest.mock('./apple-button', () => {
  const { Text } = jest.requireActual('react-native')
  return { AppleButton: () => <Text>sheet</Text> }
})

const onError = jest.fn()
const all = {
  web: ['google', 'apple'],
  native: ['apple'],
  passkey: true,
} as never

beforeEach(() => jest.clearAllMocks())

it('uses Apple’s own sheet on an iPhone, the browser for the rest', async () => {
  jest.mocked(otherWays).mockResolvedValue(all)
  jest.mocked(appleSheetAvailable).mockResolvedValue(true)
  await render(<OtherWays onError={onError} />)
  expect(await screen.findByText('sheet')).toBeTruthy()
  expect(screen.getByText('Continuer avec Google')).toBeTruthy()
  expect(screen.getByText('Continuer avec une passkey')).toBeTruthy()
  expect(screen.queryByText('Continuer avec Apple')).toBeNull()
})

it('finishes with the code of the browser, and explains a refusal', async () => {
  jest.mocked(otherWays).mockResolvedValue(all)
  jest.mocked(appleSheetAvailable).mockResolvedValue(false)
  await render(<OtherWays onError={onError} />)
  const apple = await screen.findByText('Continuer avec Apple')

  const handoff = { code: 'abc', verifier: 'secret' }
  jest.mocked(askBrowser).mockResolvedValueOnce(handoff)
  mockFinish.mockResolvedValueOnce({ ok: true })
  await fireEvent.press(apple)
  expect(askBrowser).toHaveBeenCalledWith('apple')
  expect(mockFinish).toHaveBeenCalledWith(handoff)

  jest.mocked(askBrowser).mockResolvedValueOnce({ refusal: 'Non.' })
  await fireEvent.press(apple)
  expect(onError).toHaveBeenLastCalledWith('Non.')
})
