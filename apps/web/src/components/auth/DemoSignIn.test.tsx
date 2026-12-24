import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { DemoSignIn } from './DemoSignIn'

const { demoControllerSignIn, navigate, refresh, toastError } = vi.hoisted(
  () => ({
    demoControllerSignIn: vi.fn(),
    navigate: vi.fn(),
    refresh: vi.fn(),
    toastError: vi.fn(),
  }),
)

vi.mock('@temply/api-client', () => ({ demoControllerSignIn }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }))
vi.mock('#/lib/auth-context', () => ({ useAuth: () => ({ refresh }) }))
vi.mock('sonner', () => ({ toast: { error: toastError } }))

describe('DemoSignIn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const open = () =>
    userEvent.click(
      screen.getByRole('button', { name: 'Ouvrir le compte de démo' }),
    )

  it('opens the app in one tap', async () => {
    demoControllerSignIn.mockResolvedValue({ data: {} })
    render(<DemoSignIn />)
    await open()
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/' }))
    expect(refresh).toHaveBeenCalled()
  })

  it('says it when the server refuses, and stays there', async () => {
    demoControllerSignIn.mockResolvedValue({ error: {} })
    render(<DemoSignIn />)
    await open()
    await waitFor(() => expect(toastError).toHaveBeenCalled())
    expect(navigate).not.toHaveBeenCalled()
  })
})
