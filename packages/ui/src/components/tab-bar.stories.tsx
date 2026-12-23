import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  BellIcon,
  HouseIcon,
  SearchIcon,
  SettingsIcon,
  UserIcon,
} from 'lucide-react'
import { expect, within } from 'storybook/test'

import { TabBar, TabBarLink } from './tab-bar'

const meta = {
  title: 'Navigation/TabBar',
  component: TabBar,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          "La navigation du téléphone, en bas de l'écran : deux à cinq onglets, un mot chacun. Avec un routeur : `<TabBarLink asChild …><Link to=… /></TabBarLink>`.",
      },
    },
  },
  decorators: [
    // `transform` keeps the bar inside this box instead of the window.
    (Story) => (
      <div className="mx-auto h-40 w-80 transform bg-background">
        <Story />
      </div>
    ),
  ],
  args: { 'aria-label': 'Navigation principale' },
} satisfies Meta<typeof TabBar>

export default meta
type Story = StoryObj<typeof meta>

export const TwoTabs: Story = {
  render: (args) => (
    <TabBar {...args}>
      <TabBarLink href="#accueil" icon={<HouseIcon />} label="Accueil" active />
      <TabBarLink href="#reglages" icon={<SettingsIcon />} label="Réglages" />
    </TabBar>
  ),
}

export const FiveTabs: Story = {
  render: (args) => (
    <TabBar {...args}>
      <TabBarLink href="#1" icon={<HouseIcon />} label="Accueil" />
      <TabBarLink href="#2" icon={<SearchIcon />} label="Recherche" />
      <TabBarLink
        href="#3"
        icon={<BellIcon />}
        label="Notifications"
        count={128}
        countLabel="non lues"
        active
      />
      <TabBarLink href="#4" icon={<UserIcon />} label="Profil" count={0} />
      <TabBarLink asChild icon={<SettingsIcon />} label="Réglages">
        <a href="#5" />
      </TabBarLink>
    </TabBar>
  ),
  play: async ({ canvasElement }) => {
    const bar = within(
      within(canvasElement).getByRole('navigation', {
        name: 'Navigation principale',
      }),
    )
    const links = bar.getAllByRole('link')
    await expect(links).toHaveLength(5)
    for (const link of links) {
      const { width, height } = link.getBoundingClientRect()
      await expect(Math.min(width, height)).toBeGreaterThanOrEqual(44)
    }
    await expect(
      bar.getByRole('link', { current: 'page' }),
    ).toHaveAccessibleName(/99\+ non lues/)
  },
}
