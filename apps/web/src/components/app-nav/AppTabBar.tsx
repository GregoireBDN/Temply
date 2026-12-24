import { Link, useLocation } from '@tanstack/react-router'
import { TabBar, TabBarLink } from '@temply/ui'
import { useAuth } from '#/lib/auth-context'
import { NAV_PAGES, isInside } from './pages'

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
        {NAV_PAGES.map((page) => {
          const { to, label, icon: Icon } = page
          return (
            <TabBarLink
              key={to}
              asChild
              icon={<Icon />}
              label={label}
              active={isInside(page, pathname)}
            >
              <Link to={to} />
            </TabBarLink>
          )
        })}
      </TabBar>
    </>
  )
}
