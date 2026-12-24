import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, userEvent, within } from 'storybook/test'

import { Segmented } from './segmented'

const meta = {
  title: 'Forms/Segmented',
  component: Segmented,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Un choix parmi deux à quatre mots courts, tous visibles, avec leur nombre si besoin. Au-delà, un `NativeSelect`.',
      },
    },
  },
  args: {
    label: 'Montrer',
    value: 'open',
    options: [
      { value: 'open', label: 'À faire', count: 12 },
      { value: 'done', label: 'Faites', count: 34 },
    ],
    onChange: () => undefined,
  },
} satisfies Meta<typeof Segmented>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: function Render(args) {
    const [value, setValue] = useState(args.value)
    return <Segmented {...args} value={value} onChange={setValue} />
  },
  play: async ({ canvasElement }) => {
    const done = within(canvasElement).getByRole('radio', { name: /Faites/ })
    await userEvent.click(done)
    await expect(done).toBeChecked()
    await userEvent.click(done)
    await expect(done).toBeChecked()
  },
}

export const WithoutCount: Story = {
  args: {
    label: 'Thème',
    value: 'auto',
    options: [
      { value: 'light', label: 'Clair' },
      { value: 'dark', label: 'Sombre' },
      { value: 'auto', label: 'Auto' },
    ],
  },
}
