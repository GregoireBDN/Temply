import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RouteError } from './RouteError'

const invalidate = vi.hoisted(() => vi.fn())
vi.mock('@tanstack/react-router', () => ({ useRouter: () => ({ invalidate }) }))

const show = (error: Error) =>
  render(<RouteError error={error} reset={() => undefined} />)

describe('RouteError', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    invalidate.mockReset().mockResolvedValue(undefined)
  })

  it('tries again on demand, without showing the raw message', async () => {
    show(new Error('column "x" does not exist'))
    expect(screen.queryByText(/column/)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(invalidate).toHaveBeenCalledOnce()
  })

  it('tries again by itself when the connection is back', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false)
    show(new TypeError('Failed to fetch'))
    expect(screen.getByText('Hors ligne')).toBeInTheDocument()
    fireEvent(window, new Event('online'))
    expect(invalidate).toHaveBeenCalledOnce()
  })
})
