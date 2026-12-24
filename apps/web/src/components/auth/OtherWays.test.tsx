import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { OtherWays } from './OtherWays'

const { oAuthControllerProviders, passkeysSupported } = vi.hoisted(() => ({
  oAuthControllerProviders: vi.fn(),
  passkeysSupported: vi.fn(() => false),
}))

vi.mock('@temply/api-client', () => ({ oAuthControllerProviders }))
vi.mock('#/lib/passkeys', () => ({ passkeysSupported }))
vi.mock('./use-passkey-sign-in', () => ({
  usePasskeySignIn: () => ({ busy: false, signIn: vi.fn() }),
}))

describe('OtherWays', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('links to the providers set up on the server only', async () => {
    oAuthControllerProviders.mockResolvedValue({
      data: { web: ['google'], native: [] },
    })
    render(<OtherWays tone="middle" withPasskey />)

    const google = await screen.findByRole('link', {
      name: 'Continuer avec Google',
    })
    expect(google).toHaveAttribute('href', '/api/auth/google')
    expect(screen.queryByText('Apple')).toBeNull()
  })

  it('shows nothing when none is, or without an answer', async () => {
    oAuthControllerProviders.mockResolvedValue({ data: undefined })
    const { container } = render(<OtherWays tone="middle" withPasskey />)

    await waitFor(() => expect(oAuthControllerProviders).toHaveBeenCalled())
    await waitFor(() => expect(container).toBeEmptyDOMElement())
  })

  it('offers a passkey to sign in, not to sign up', async () => {
    passkeysSupported.mockReturnValue(true)
    oAuthControllerProviders.mockResolvedValue({ data: undefined })
    const { rerender } = render(<OtherWays tone="middle" withPasskey />)
    expect(
      await screen.findByRole('button', { name: /^Passkey/ }),
    ).toBeInTheDocument()

    rerender(<OtherWays tone="middle" withPasskey={false} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
