import { APP_NAME } from '#/lib/pwa/manifest'
import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { Wordmark } from './Wordmark'

it('shows the name three times and says it once', () => {
  render(<Wordmark />)
  expect(screen.getAllByText(APP_NAME)).toHaveLength(3)
  expect(screen.getAllByRole('img', { name: APP_NAME })).toHaveLength(1)
})
