import { Link, useLocation } from '@tanstack/react-router'
import { TabBar, TabBarLink } from '@temply/ui'
import { HouseIcon, SettingsIcon } from 'lucide-react'
import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'

const TABS = [
  {
    to: ROUTES.home,
    label: 'Accueil',
    icon: HouseIcon,
    pages: [ROUTES.home],
  },
  {
    to: ROUTES.profile,
    label: 'Réglages',
    icon: SettingsIcon,
    pages: [ROUTES.profile, ROUTES.notifications],
  },
] as const

/** The phone's navigation, once signed in; the header has it on a computer. */
export function AppTabBar() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  if (!user) return null
  return (
    <>
      {/* The room the bar covers, at the end of the page. */}
      <div
        aria-hidden
        className="h-[calc(56px+env(safe-area-inset-bottom))] shrink-0 md:hidden"
      />
      <TabBar aria-label="Navigation principale" className="md:hidden">
        {TABS.map(({ to, label, icon: Icon, pages }) => (
          <TabBarLink
            key={to}
            asChild
            icon={<Icon />}
            label={label}
            active={(pages as readonly string[]).includes(pathname)}
          >
            <Link to={to} />
          </TabBarLink>
        ))}
      </TabBar>
    </>
  )
}
