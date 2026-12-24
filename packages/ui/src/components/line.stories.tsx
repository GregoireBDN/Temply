import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, userEvent, within } from 'storybook/test'

import {
  Line,
  LineAction,
  LineChoice,
  LineInput,
  LineSelect,
  Lines,
} from './line'
import { Skeleton } from './skeleton'
import { Switch } from './switch'

const meta = {
  title: 'Display/Line',
  component: Line,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Une chose par ligne : son nom, sa valeur en grand, et le mot qui agit dessus. Pour des réglages ou une liste, à la place des cartes.',
      },
    },
  },
  decorators: [
    // The margin of a screen: the contact area of a switch goes past the line.
    (Story) => (
      <div className="p-4">
        <Story />
      </div>
    ),
  ],
  args: { label: 'Nom' },
} satisfies Meta<typeof Line>

export default meta
type Story = StoryObj<typeof meta>

const THEMES = [
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
  { value: 'auto', label: 'Auto' },
] as const

function Settings() {
  const [theme, setTheme] = useState<'light' | 'dark' | 'auto'>('light')
  return (
    <Lines>
      <Line label="Nom" action={<LineAction>Modifier</LineAction>}>
        Camille Démo
      </Line>
      <Line label="Email vérifié">camille.demo.au.nom.long@exemple.fr</Line>
      <Line label="Apparence">
        <LineChoice value={theme} options={THEMES} onChange={setTheme} />
      </Line>
      <Line label="Heures calmes" action={<Switch aria-label="Activer" />}>
        De 22:00 à 08:00
      </Line>
      <Line label="Appareils">
        <Skeleton className="h-6 w-40" />
      </Line>
    </Lines>
  )
}

export const AllKinds: Story = {
  render: () => <Settings />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Sombre' }))
    await expect(
      canvas.getByRole('button', { pressed: true }),
    ).toHaveAccessibleName('Sombre')
    await expect(canvas.getByRole('group', { name: 'Nom' })).toBeVisible()
  },
}

export const Typing: Story = {
  render: () => (
    <Lines>
      <Line label="Nom" action={<LineAction>Enregistrer</LineAction>}>
        <LineInput aria-label="Nom" defaultValue="Camille Démo" />
      </Line>
    </Lines>
  ),
}

const SORTS = [
  { value: 'newest', label: 'Récentes' },
  { value: 'text', label: 'De A à Z' },
] as const

function Sorted() {
  const [sort, setSort] = useState<'newest' | 'text'>('newest')
  return (
    <LineSelect label="Trier" value={sort} options={SORTS} onChange={setSort} />
  )
}

/** Seule sa valeur se voit : le tri d’une liste. */
export const Select: Story = {
  render: () => <Sorted />,
  play: async ({ canvasElement }) => {
    const select = within(canvasElement).getByLabelText('Trier')
    await userEvent.selectOptions(select, 'text')
    await expect(select).toHaveValue('text')
  },
}
