import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import Header from './Header'

const page = vi.hoisted(() => ({
  pathname: '/',
  user: null as { name: string } | null,
}))

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: page.pathname }),
  useMatch: () =>
    page.pathname === '/' ? { loaderData: { user: page.user } } : undefined,
  useNavigate: () => vi.fn(),
}))

beforeEach(() => {
  page.pathname = '/'
  page.user = null
})

it('leads a visitor to the sign-in page', () => {
  render(<Header />)
  const links = screen.getAllByRole('link')
  expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/auth'])
  expect(screen.queryByRole('navigation')).toBeNull()
})

it('says where a signed-in user is', () => {
  page.pathname = '/notifications'
  render(<Header />)
  const current = (name: string) =>
    screen.getByRole('link', { name }).getAttribute('aria-current')
  expect(current('Réglages')).toBe('true')
  expect(current('Accueil')).toBeNull()
  expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeTruthy()
})

it('shows only the name on the sign-in page', () => {
  page.pathname = '/auth'
  render(<Header />)
  expect(screen.getAllByRole('link')).toHaveLength(1)
})
