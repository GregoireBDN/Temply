import { render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, expect, it, vi } from 'vitest'
import { NoteDashboard } from './NoteDashboard'

const summary = vi.hoisted(() => vi.fn())
vi.mock('@temply/api-client', () => ({ noteControllerSummary: summary }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))

const data = {
  open: 12,
  done: 34,
  waiting: 3,
  week: [4, 7, 3, 9, 0, 0, 0],
  today: 3,
  lastWeek: 18,
}

beforeEach(() => vi.resetAllMocks())

it('adds up the week, and compares it with the last one', async () => {
  summary.mockResolvedValue({ data })
  render(<NoteDashboard />)
  expect(await screen.findByText('23')).toBeInTheDocument()
  expect(
    screen.getByText('5 de plus que la semaine dernière'),
  ).toBeInTheDocument()
  const days = within(screen.getByRole('list')).getAllByRole('listitem')
  expect(days.map((day) => day.textContent)).toEqual([
    'Lun4',
    'Mar7',
    'Mer3',
    'Auj.9',
    'Ven',
    'Sam',
    'Dim',
  ])
})

it.each([
  [23, 'Autant que la semaine dernière'],
  [25, '2 de moins que la semaine dernière'],
])('against %i: %s', async (lastWeek, words) => {
  summary.mockResolvedValue({ data: { ...data, lastWeek } })
  render(<NoteDashboard />)
  expect(await screen.findByText(words)).toBeInTheDocument()
})

it('invites to write the first note', async () => {
  summary.mockResolvedValue({ data: { ...data, open: 0, done: 0 } })
  render(<NoteDashboard />)
  expect(
    await screen.findByRole('link', { name: 'Écrire une note' }),
  ).toBeInTheDocument()
})

it('offers to try again', async () => {
  summary.mockResolvedValue({})
  render(<NoteDashboard />)
  expect(
    await screen.findByRole('button', { name: 'Réessayer' }),
  ).toBeInTheDocument()
})
