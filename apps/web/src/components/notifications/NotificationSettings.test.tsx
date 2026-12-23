import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { NotificationSettings } from './NotificationSettings'

const api = vi.hoisted(() => ({
  notificationControllerSettings: vi.fn(),
  notificationControllerChooseKind: vi.fn(),
  notificationControllerChooseQuietHours: vi.fn(),
  notificationControllerTest: vi.fn(),
}))
const push = vi.hoisted(() => ({
  readPushState: vi.fn(),
  turnPushOn: vi.fn(),
  turnPushOff: vi.fn(),
}))
const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }))
vi.mock('@temply/api-client', () => api)
vi.mock('#/lib/pwa/push', () => push)
vi.mock('sonner', () => ({ toast }))

const settings = {
  kinds: [
    {
      kind: 'new_sign_in',
      label: 'Nouvelle connexion',
      push: true,
      email: true,
      emailLocked: false,
    },
    {
      kind: 'account_security',
      label: 'Sécurité du compte',
      push: true,
      email: true,
      emailLocked: true,
    },
  ],
  quietHours: {
    enabled: true,
    startMinute: 1320,
    endMinute: 480,
    timeZone: 'Europe/Paris',
  },
  thisDevice: false,
  pushKey: 'key',
}
const saved = { response: new Response() }
const refused = { response: new Response(null, { status: 500 }) }

beforeEach(() => {
  vi.resetAllMocks()
  api.notificationControllerSettings.mockImplementation(async () => ({
    data: { ...settings },
  }))
  push.readPushState.mockResolvedValue('off')
})

it('saves one channel of one kind, never a locked email', async () => {
  api.notificationControllerChooseKind.mockResolvedValue(saved)
  render(<NotificationSettings />)
  const email = await screen.findByLabelText('Nouvelle connexion : Email')
  await userEvent.click(email)
  expect(api.notificationControllerChooseKind).toHaveBeenCalledWith(
    expect.objectContaining({
      path: { kind: 'new_sign_in' },
      body: { push: true, email: false },
    }),
  )
  expect(email).not.toBeChecked()
  expect(screen.getByLabelText('Sécurité du compte : Email')).toBeDisabled()
})

it('shows what is really saved after a failure', async () => {
  api.notificationControllerChooseKind.mockResolvedValue(refused)
  render(<NotificationSettings />)
  const box = await screen.findByLabelText('Nouvelle connexion : Appareils')
  await userEvent.click(box)
  expect(toast.error).toHaveBeenCalled()
  await waitFor(() => expect(box).toBeChecked())
})

it('saves a quiet hour once chosen, and refuses twice the same', async () => {
  api.notificationControllerChooseQuietHours.mockResolvedValue(saved)
  render(<NotificationSettings />)
  const start = await screen.findByLabelText('De')
  expect(start).toHaveValue('22:00')
  fireEvent.change(start, { target: { value: '23:30' } })
  expect(api.notificationControllerChooseQuietHours).not.toHaveBeenCalled()
  fireEvent.blur(start)
  expect(
    api.notificationControllerChooseQuietHours.mock.calls[0][0].body,
  ).toMatchObject({ enabled: true, startMinute: 1410, endMinute: 480 })

  const end = screen.getByLabelText('À')
  fireEvent.change(end, { target: { value: '23:30' } })
  fireEvent.blur(end)
  expect(toast.error).toHaveBeenCalledWith('Choisissez deux heures différentes')
  expect(api.notificationControllerChooseQuietHours).toHaveBeenCalledTimes(1)
})

it('turns this device on, then tries it', async () => {
  push.turnPushOn.mockResolvedValue('on')
  api.notificationControllerTest.mockResolvedValue({ data: { sent: true } })
  render(<NotificationSettings />)
  await userEvent.click(await screen.findByLabelText('Sur cet appareil'))
  expect(push.turnPushOn).toHaveBeenCalledWith('key')
  await userEvent.click(
    await screen.findByRole('button', { name: 'Envoyer un essai' }),
  )
  expect(toast.success).toHaveBeenCalledWith('Essai envoyé')
})

it('shows this device off once the server has dropped it', async () => {
  push.readPushState.mockResolvedValueOnce('on')
  api.notificationControllerTest.mockResolvedValue({ data: { sent: false } })
  render(<NotificationSettings />)
  await userEvent.click(
    await screen.findByRole('button', { name: 'Envoyer un essai' }),
  )
  expect(toast.error).toHaveBeenCalled()
  await waitFor(() =>
    expect(screen.getByLabelText('Sur cet appareil')).not.toBeChecked(),
  )
})

it('says how to allow them on an iPhone', async () => {
  push.readPushState.mockResolvedValue('install')
  render(<NotificationSettings />)
  expect(await screen.findByText(/écran d’accueil/)).toBeInTheDocument()
  expect(screen.queryByLabelText('Sur cet appareil')).not.toBeInTheDocument()
})

it('offers to try again when the settings cannot be read', async () => {
  api.notificationControllerSettings.mockResolvedValue({})
  render(<NotificationSettings />)
  expect(
    await screen.findByRole('button', { name: 'Réessayer' }),
  ).toBeInTheDocument()
})
