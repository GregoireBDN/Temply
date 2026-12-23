import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'

import { Button } from './button'
import { ErrorState } from './error-state'

const meta = {
  title: 'Feedback/ErrorState',
  component: ErrorState,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          "Remplace un écran ou une carte qui n'a pas pu s'afficher, avec une sortie : « Réessayer », « Retour à l'accueil ».",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
  args: { action: <Button>Réessayer</Button> },
} satisfies Meta<typeof ErrorState>

export default meta
type Story = StoryObj<typeof meta>

export const Unexpected: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent(
      'Une erreur est survenue',
    )
  },
}

export const Offline: Story = { args: { kind: 'offline' } }

export const Server: Story = { args: { kind: 'server' } }

export const NotFound: Story = {
  args: { kind: 'not-found', action: <Button>Retour à l'accueil</Button> },
}

export const OwnWords: Story = {
  args: { title: 'Les appareils ne se chargent pas', size: 'sm' },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByText('Une erreur est survenue'),
    ).toBeNull()
  },
}
