import { act, render, screen } from '@testing-library/react-native'
import { AppState, Text } from 'react-native'
import * as api from './api'
import { SessionProvider, useUser } from './session'

jest.mock('./api')

const loadUser = jest.mocked(api.loadUser)

function EmailState() {
  return <Text>{useUser()?.emailVerifiedAt ? 'confirmé' : 'à confirmer'}</Text>
}

it('reads the user again when the app comes back to the front', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener')
  const user = { id: '1', name: 'Test', email: 'test@example.com' }
  loadUser.mockResolvedValueOnce({ ...user, emailVerifiedAt: null } as never)
  await render(
    <SessionProvider>
      <EmailState />
    </SessionProvider>,
  )
  expect(await screen.findByText('à confirmer')).toBeTruthy()

  loadUser.mockResolvedValueOnce({
    ...user,
    emailVerifiedAt: '2026-01-01T00:00:00.000Z',
  } as never)
  const onChange = listen.mock.calls.find(([type]) => type === 'change')?.[1]
  await act(async () => onChange?.('active'))
  expect(await screen.findByText('confirmé')).toBeTruthy()
})
