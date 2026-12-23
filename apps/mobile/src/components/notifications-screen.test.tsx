import {
  notificationControllerChooseKind,
  notificationControllerSettings,
} from '@temply/api-client'
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { Alert } from 'react-native'
import NotificationsScreen from '@/app/(app)/settings/notifications'
import { turnPushOn } from '@/lib/push'

jest.mock('@temply/api-client', () => ({
  notificationControllerSettings: jest.fn(),
  notificationControllerChooseKind: jest.fn(),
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

beforeEach(() => {
  jest
    .mocked(notificationControllerSettings)
    .mockResolvedValue({ data: settings } as never)
})

it('shows the quiet hours, and no switch for an email always sent', async () => {
  await render(<NotificationsScreen />)
  expect(await screen.findByText('22:00 – 08:00')).toBeTruthy()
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
