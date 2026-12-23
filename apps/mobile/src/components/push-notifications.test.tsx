import { render } from '@testing-library/react-native'
import * as Notifications from 'expo-notifications'
import { PushNotifications } from './push-notifications'

const mockPush = jest.fn()
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }))
jest.mock('@/lib/push', () => ({ restorePush: jest.fn() }))

const tapped = (data: object) =>
  jest.mocked(Notifications.useLastNotificationResponse).mockReturnValue({
    notification: { request: { content: { data } } },
  } as never)

beforeEach(() => jest.clearAllMocks())

it('opens the screen of the page, once', async () => {
  tapped({ url: '/profile' })
  await render(<PushNotifications />)
  expect(mockPush).toHaveBeenCalledWith('/settings')
  expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled()
})

it('only opens the app for a page it does not have', async () => {
  tapped({ url: '/unknown' })
  await render(<PushNotifications />)
  tapped({})
  await render(<PushNotifications />)
  expect(mockPush).not.toHaveBeenCalled()
})
