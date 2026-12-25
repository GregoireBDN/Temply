import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import {
  notificationControllerChooseKind,
  notificationControllerChooseQuietHours,
  notificationControllerSettings,
} from '@temply/api-client'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert, Platform } from 'react-native'
import NotificationsScreen from '@/app/(app)/settings/notifications'
import { turnPushOn } from '@/lib/push'

jest.mock('@temply/api-client', () => ({
  notificationControllerSettings: jest.fn(),
  notificationControllerChooseKind: jest.fn(),
  notificationControllerChooseQuietHours: jest.fn(),
}))
jest.mock('@/lib/push', () => ({ pushAvailable: true, turnPushOn: jest.fn() }))

const kind = { push: true, email: true, emailLocked: false }
const settings = {
  kinds: [
    { ...kind, kind: 'new_sign_in', label: 'Connexion' },
    { ...kind, kind: 'account_security', label: 'Compte', emailLocked: true },
  ],
  quietHours: { enabled: true, startMinute: 1320, endMinute: 480 },
  thisDevice: false,
}

/** What the row of the iPhone shows: its picker holds a date. */
function time(label: string) {
  const date = new Date(screen.getByLabelText(label).props.date)
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
}
const at = (hours: number, minutes = 0) => new Date(2001, 0, 1, hours, minutes)
async function turnTo(label: string, date: Date) {
  const nativeEvent = { timestamp: date.getTime(), utcOffset: 0 }
  await fireEvent(screen.getByLabelText(label), 'change', { nativeEvent })
}
const close = (label: string) =>
  fireEvent(screen.getByLabelText(label), 'pickerDismiss')
const answer = (ok: boolean) =>
  jest
    .mocked(notificationControllerChooseQuietHours)
    .mockResolvedValue({ response: { ok } } as never)

beforeEach(() => {
  jest.clearAllMocks()
  jest
    .mocked(notificationControllerSettings)
    .mockResolvedValue({ data: settings } as never)
})

it('shows the quiet hours, and no switch for an email always sent', async () => {
  await render(<NotificationsScreen />)
  expect(await screen.findByText('Heures calmes')).toBeTruthy()
  expect(time('De')).toBe('22:00')
  expect(time('À')).toBe('8:00')
  expect(screen.getByLabelText('Compte : Appareils')).toBeTruthy()
  expect(screen.queryByLabelText('Compte : Email')).toBeNull()
})

it('shows what is really saved after a failure', async () => {
  jest
    .mocked(notificationControllerChooseKind)
    .mockResolvedValue({ response: { ok: false } } as never)
  await render(<NotificationsScreen />)
  const email = await screen.findByLabelText('Connexion : Email')
  await fireEvent(email, 'valueChange', false)
  expect(notificationControllerChooseKind).toHaveBeenCalledWith({
    path: { kind: 'new_sign_in' },
    body: { push: true, email: false },
  })
  expect(await screen.findByText(/pas été enregistré/)).toBeTruthy()
  expect(screen.getByLabelText('Connexion : Email').props.value).toBe(true)
})

it('leads to the system settings after a refusal', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined)
  jest.mocked(turnPushOn).mockResolvedValue('denied')
  await render(<NotificationsScreen />)
  const device = await screen.findByLabelText('Sur cet appareil')
  await fireEvent(device, 'valueChange', true)
  await waitFor(() => expect(alert).toHaveBeenCalled())
  expect(screen.getByLabelText('Sur cet appareil').props.value).toBe(false)
})

it('saves a time once, when its picker closes', async () => {
  answer(true)
  await render(<NotificationsScreen />)
  await screen.findByLabelText('De')
  await turnTo('De', at(23))
  await turnTo('De', at(23, 15))
  expect(notificationControllerChooseQuietHours).not.toHaveBeenCalled()
  await close('De')
  expect(notificationControllerChooseQuietHours).toHaveBeenCalledTimes(1)
  expect(notificationControllerChooseQuietHours).toHaveBeenCalledWith({
    body: {
      ...settings.quietHours,
      startMinute: 1395,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  })
  expect(time('De')).toBe('23:15')
})

it('saves nothing when the time did not change', async () => {
  await render(<NotificationsScreen />)
  await screen.findByLabelText('De')
  await close('De')
  await turnTo('De', at(23))
  await turnTo('De', at(22))
  await close('De')
  expect(notificationControllerChooseQuietHours).not.toHaveBeenCalled()
})

it('goes back to the saved time after a failure, without network too', async () => {
  answer(false)
  await render(<NotificationsScreen />)
  await screen.findByLabelText('À')
  jest.mocked(notificationControllerSettings).mockResolvedValue({} as never)
  await turnTo('À', at(9))
  await close('À')
  expect(await screen.findByText(/pas été enregistré/)).toBeTruthy()
  expect(time('À')).toBe('8:00')
})

it('hides the times when the quiet hours are off', async () => {
  answer(true)
  await render(<NotificationsScreen />)
  await fireEvent(
    await screen.findByLabelText('Heures calmes'),
    'valueChange',
    false,
  )
  expect(screen.queryByLabelText('De')).toBeNull()
})

it('opens the clock of Android from the row', async () => {
  answer(true)
  const platform = jest.replaceProperty(Platform, 'OS', 'android')
  const open = jest
    .spyOn(DateTimePickerAndroid, 'open')
    .mockImplementation(() => undefined)
  await render(<NotificationsScreen />)
  await fireEvent.press(await screen.findByText('08:00'))
  const { value, onValueChange } = open.mock.calls[0][0]
  expect(value).toEqual(at(8))
  const nativeEvent = { timestamp: at(7, 30).getTime(), utcOffset: 0 }
  await act(async () => onValueChange?.({ nativeEvent }, at(7, 30)))
  expect(screen.getByText('07:30')).toBeTruthy()
  platform.restore()
})
