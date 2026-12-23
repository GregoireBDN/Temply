import type { Meta, StoryObj } from '@storybook/react-vite'
import { InboxIcon, SearchIcon } from 'lucide-react'
import { expect, fn, within } from 'storybook/test'

import { Button } from './button'
import { Card, CardContent, CardHeader, CardTitle } from './card'
import { EmptyState } from './empty-state'

const meta = {
  title: 'Display/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          "Ce qu'un écran ou une carte montre quand il n'y a rien : une icône, quelques mots, une action. Pas de phrase d'explication.",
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
  args: { icon: <InboxIcon />, title: 'Aucun message' },
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

const onCreate = fn()

export const Default: Story = {
  args: { action: <Button onClick={onCreate}>Écrire un message</Button> },
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement)
    await expect(
      canvas.getByRole('heading', { name: 'Aucun message' }),
    ).toBeVisible()
    await userEvent.click(canvas.getByRole('button'))
    await expect(onCreate).toHaveBeenCalled()
  },
}

export const InCard: Story = {
  args: {
    icon: <SearchIcon />,
    title: 'Aucun résultat',
    tone: 'muted',
    size: 'sm',
    heading: 'h3',
  },
  render: (args) => (
    <Card>
      <CardHeader>
        <CardTitle>Recherche</CardTitle>
      </CardHeader>
      <CardContent>
        <EmptyState {...args} />
      </CardContent>
    </Card>
  ),
}

export const LongText: Story = {
  args: {
    title: 'Aucune conversation archivée dans cet espace de travail partagé',
    note: 'archives-du-service-communication@exemple-tres-long.fr',
    className: 'wrap-anywhere',
  },
}
