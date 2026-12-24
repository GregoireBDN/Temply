import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import LandingPage from './LandingPage'
import { cleanName, renamed } from './landing/names'

const field = () => screen.getByLabelText('Nom de votre app')

it('writes the visitor’s name everywhere', () => {
  render(<LandingPage />)
  fireEvent.change(field(), { target: { value: 'Ma Cave' } })

  expect(screen.getByText('pnpm create-app "Ma Cave"')).toBeTruthy()
  expect(screen.getByText('com.example.macave')).toBeTruthy()
  expect(screen.getByText('@ma-cave/ui')).toBeTruthy()
  expect(screen.getByText('ma_cave')).toBeTruthy()
})

it('falls back to the example while the field is empty', () => {
  render(<LandingPage />)
  fireEvent.change(field(), { target: { value: '' } })
  expect(screen.getByText('pnpm create-app "Carnet"')).toBeTruthy()
})

it('copies the whole command', async () => {
  const user = userEvent.setup()
  const write = vi.spyOn(navigator.clipboard, 'writeText')
  render(<LandingPage />)
  await user.click(screen.getByRole('button', { name: 'Copier la commande' }))
  expect(write).toHaveBeenCalledWith(
    'git clone https://github.com/GregoireBDN/Temply\ncd Temply\npnpm create-app "Carnet"',
  )
  expect(await screen.findByRole('button', { name: 'Copié' })).toBeTruthy()
})

it('keeps only what create-app accepts, so the command stays safe', () => {
  expect(cleanName('"$(rm)`; 2Été d\'ici')).toBe('rm 2Été d’ici')
  expect(cleanName('42 日本')).toBe('')
  expect(renamed('Été')[3]?.value).toBe('@ete/ui')
})
