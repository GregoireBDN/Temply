import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ProviderButtons } from './ProviderButtons'

const { oAuthControllerProviders } = vi.hoisted(() => ({
  oAuthControllerProviders: vi.fn(),
}))

vi.mock('@temply/api-client', () => ({ oAuthControllerProviders }))

describe('ProviderButtons', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('links to the providers set up on the server only', async () => {
    oAuthControllerProviders.mockResolvedValue({
      data: { web: ['google'], native: [] },
    })
    render(<ProviderButtons />)

    const google = await screen.findByRole('link', {
      name: 'Continuer avec Google',
    })
    expect(google).toHaveAttribute(
      'href',
      expect.stringMatching(/\/api\/auth\/google$/),
    )
    expect(screen.queryByText('Continuer avec Apple')).toBeNull()
  })

  it('shows nothing when none is, or without an answer', async () => {
    oAuthControllerProviders.mockResolvedValue({ data: undefined })
    const { container } = render(<ProviderButtons />)

    await waitFor(() => expect(oAuthControllerProviders).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })
})
