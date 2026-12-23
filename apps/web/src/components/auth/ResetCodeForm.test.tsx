import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ResetCodeForm } from './ResetCodeForm'

const { authControllerResetPasswordWithCode, toastError } = vi.hoisted(() => ({
  authControllerResetPasswordWithCode: vi.fn(),
  toastError: vi.fn(),
}))

vi.mock('@temply/api-client', () => ({ authControllerResetPasswordWithCode }))
vi.mock('sonner', () => ({ toast: { error: toastError } }))

describe('ResetCodeForm', () => {
  beforeEach(() => vi.clearAllMocks())

  async function fill() {
    const user = userEvent.setup()
    render(<ResetCodeForm email="user@test.com" />)
    const submit = screen.getByRole('button', {
      name: 'Valider',
    })
    expect(submit).toBeDisabled()
    await user.type(screen.getByLabelText('Code'), '012345')
    await user.type(
      screen.getByLabelText('Nouveau mot de passe'),
      'long-enough',
    )
    await user.click(submit)
  }

  it('sends the email, the code with its leading zero and the password', async () => {
    authControllerResetPasswordWithCode.mockResolvedValue({ data: {} })
    await fill()
    expect(await screen.findByText(/Mot de passe changé/)).toBeInTheDocument()
    expect(authControllerResetPasswordWithCode).toHaveBeenCalledWith({
      body: { email: 'user@test.com', code: '012345', password: 'long-enough' },
      throwOnError: false,
    })
  })

  it('keeps the form and says why when the code is refused', async () => {
    authControllerResetPasswordWithCode.mockResolvedValue({
      error: {},
      response: new Response(null, { status: 400 }),
    })
    await fill()
    expect(toastError).toHaveBeenCalledWith(expect.stringContaining('expiré'))
    expect(screen.getByLabelText('Code')).toBeInTheDocument()
  })
})
