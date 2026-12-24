import type { Meta, StoryObj } from '@storybook/react-vite'

import { BarChart } from './bar-chart'

const meta = {
  title: 'Display/BarChart',
  component: BarChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Quelques valeurs côte à côte, chacune écrite au-dessus de sa barre : pas d’axe à lire. La barre du moment ressort, ce qui n’est pas encore arrivé est en pointillé.',
      },
    },
  },
  args: {
    'aria-label': 'Notes faites cette semaine, par jour',
    bars: [
      { label: 'Lun', value: 4 },
      { label: 'Mar', value: 7 },
      { label: 'Mer', value: 0 },
      { label: 'Auj.', value: 9, state: 'current' },
      { label: 'Ven', value: 0, state: 'ahead' },
      { label: 'Sam', value: 0, state: 'ahead' },
      { label: 'Dim', value: 0, state: 'ahead' },
    ],
  },
} satisfies Meta<typeof BarChart>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Months: Story = {
  args: {
    'aria-label': 'Dépenses par mois',
    bars: [
      { label: 'Sept.', value: 820 },
      { label: 'Oct.', value: 1140 },
      { label: 'Nov.', value: 960 },
      { label: 'Déc.', value: 410, state: 'current' },
    ],
    format: (value) => `${value} €`,
  },
}
