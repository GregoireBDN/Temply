import {
  notificationControllerRemoveDevice,
  notificationControllerSavePhone,
} from '@temply/api-client'
import * as Notifications from 'expo-notifications'
import * as SecureStore from 'expo-secure-store'
import { restorePush, silencePhone, turnPushOff, turnPushOn } from './push'

jest.mock('expo-constants', () => ({
  expoConfig: { extra: { eas: { projectId: 'project' } } },
}))
jest.mock('@temply/api-client', () => ({
  notificationControllerRemoveDevice: jest.fn(),
  notificationControllerSavePhone: jest.fn(),
}))

const save = jest.mocked(notificationControllerSavePhone)
const ask = jest.mocked(Notifications.requestPermissionsAsync)
const granted = (value: boolean) => ({ granted: value }) as never
const answer = (ok: boolean) => ({ response: { ok } }) as never

beforeEach(async () => {
  jest.clearAllMocks()
  await SecureStore.deleteItemAsync('settings.push')
  jest
    .mocked(Notifications.getExpoPushTokenAsync)
    .mockResolvedValue({ type: 'expo', data: 'ExponentPushToken[abc]' })
  jest
    .mocked(Notifications.getPermissionsAsync)
    .mockResolvedValue(granted(true))
  save.mockResolvedValue(answer(true))
})

it('never asks the permission before the person turns them on', async () => {
  await restorePush()
  expect(ask).not.toHaveBeenCalled()
  expect(save).not.toHaveBeenCalled()
})

it('registers the phone, and again at the next session', async () => {
  ask.mockResolvedValue(granted(true))
  expect(await turnPushOn()).toBe('on')
  expect(save).toHaveBeenCalledWith({
    body: { token: 'ExponentPushToken[abc]' },
  })
  await silencePhone()
  expect(Notifications.unregisterForNotificationsAsync).toHaveBeenCalled()
  await restorePush()
  expect(save).toHaveBeenCalledTimes(2)
  expect(ask).toHaveBeenCalledTimes(1)
})

it('forgets the choice once turned off', async () => {
  ask.mockResolvedValue(granted(true))
  await turnPushOn()
  jest
    .mocked(notificationControllerRemoveDevice)
    .mockResolvedValue(answer(true))
  expect(await turnPushOff()).toBe(true)
  await restorePush()
  expect(save).toHaveBeenCalledTimes(1)
})

it('tells a refusal from a failure', async () => {
  ask.mockResolvedValue(granted(false))
  expect(await turnPushOn()).toBe('denied')
  expect(save).not.toHaveBeenCalled()
  ask.mockResolvedValue(granted(true))
  save.mockResolvedValue(answer(false))
  expect(await turnPushOn()).toBe('failed')
})
