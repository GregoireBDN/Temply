import { fireEvent, render, screen } from '@testing-library/react-native'
import { askBrowser } from '@/lib/browser'
import { OtherWays } from './other-ways'

const mockFinish = jest.fn()
jest.mock('@/lib/browser', () => ({ askBrowser: jest.fn() }))
jest.mock('@/lib/session', () => ({
  useSession: () => ({ finishInBrowser: mockFinish }),
}))
jest.mock('./apple-button', () => {
  const { Text } = jest.requireActual('react-native')
  return { AppleButton: () => <Text>sheet</Text> }
})

const onError = jest.fn()
beforeEach(() => jest.clearAllMocks())

it('uses Apple’s own sheet on an iPhone, the browser for the rest', async () => {
  await render(
    <OtherWays
      tone="middle"
      ways={{ appleSheet: true, inBrowser: ['passkey', 'google'] }}
      onError={onError}
    />,
  )
  expect(screen.getByText('sheet')).toBeTruthy()
  expect(screen.getByLabelText('Continuer avec Google')).toBeTruthy()
  expect(screen.getByLabelText('Continuer avec une passkey')).toBeTruthy()
  expect(screen.queryByLabelText('Continuer avec Apple')).toBeNull()
})

it('finishes with the code of the browser, and explains a refusal', async () => {
  await render(
    <OtherWays
      tone="front"
      ways={{ appleSheet: false, inBrowser: ['google', 'apple'] }}
      onError={onError}
    />,
  )
  const apple = screen.getByLabelText('Continuer avec Apple')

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
