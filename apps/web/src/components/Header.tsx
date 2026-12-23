import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'
import { Link, useLocation } from '@tanstack/react-router'
import { Button } from '@temply/ui'
import { LogOutIcon, SettingsIcon } from 'lucide-react'
import { LogoutButton } from './app-nav'

export default function Header() {
  const { pathname } = useLocation()
  const { user, loading } = useAuth()

  const isLanding = pathname === ROUTES.home && !user

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
      <nav className="page-wrap flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:py-4">
        <h2 className="m-0 flex-shrink-0 text-base font-semibold tracking-tight">
          <Link
            to={ROUTES.home}
            className="inline-flex items-center no-underline"
          >
            <img
              src="/logo.svg"
              alt="Temply"
              className="h-8 w-auto dark:hidden"
            />
            <img
              src="/logo-dark.svg"
              alt="Temply"
              className="hidden h-8 w-auto dark:block"
            />
          </Link>
        </h2>

        <div className="ml-auto flex items-center gap-2">
          {!loading && isLanding && (
            <Button asChild size="sm">
              <Link to={ROUTES.auth}>Se connecter</Link>
            </Button>
          )}
          {user && (
            // On a phone: the tab bar, and the end of the settings.
            <div className="hidden items-center gap-2 md:flex">
              <Button
                asChild
                variant="secondary"
                ghost
                size="xl"
                pill
                iconOnly
                aria-label="Réglages"
                title="Réglages"
              >
                <Link to={ROUTES.profile}>
                  <SettingsIcon />
                </Link>
              </Button>
              <LogoutButton
                variant="secondary"
                ghost
                size="xl"
                pill
                iconOnly
                iconStart={<LogOutIcon />}
                aria-label="Se déconnecter"
                title="Se déconnecter"
              />
            </div>
          )}
        </div>
      </nav>
    </header>
  )
}
