import { useAuth } from '#/lib/auth-context'
import { ROUTES } from '#/lib/routes'
import { Link, useLocation, useMatch } from '@tanstack/react-router'
import { colors } from '@temply/tokens'
import { cn } from '@temply/ui/lib/utils'
import { LogoutButton, NAV_PAGES, isInside } from './app-nav'
import { Wordmark } from './Wordmark'

const LINK =
  'inline-flex min-h-[44px] items-center rounded-sm text-[17px] font-medium decoration-2 underline-offset-8 outline-current hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-[19px]'

/** Known from the page itself, so that the server already draws the right one. */
function useSignedInPage() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const home = useMatch({ from: '/', shouldThrow: false })
  if (pathname === ROUTES.home) return !!(home?.loaderData?.user ?? user)
  return NAV_PAGES.some((entry) => isInside(entry, pathname))
}

/** The bar at the top of every page, in the app’s colour. */
export default function Header() {
  const { pathname } = useLocation()
  const signedIn = useSignedInPage()
  // The sign-in page is made of coloured bands: a second blue one would merge.
  const plain = pathname === ROUTES.auth
  const bar = plain ? 'background' : 'primary'

  return (
    <header
      className={cn(
        'sticky top-0 z-50 pt-[env(safe-area-inset-top)]',
        plain
          ? 'bg-[var(--header-bg)] backdrop-blur-lg'
          : 'bg-primary text-primary-foreground transition-colors duration-300 motion-reduce:transition-none',
      )}
    >
      {/* The phone's status bar continues the header. */}
      <meta
        name="theme-color"
        content={colors.light[bar]}
        media="(prefers-color-scheme: light)"
      />
      <meta
        name="theme-color"
        content={colors.dark[bar]}
        media="(prefers-color-scheme: dark)"
      />
      <div
        className={cn(
          'flex h-[60px] items-center justify-between gap-4 sm:h-[68px]',
          signedIn ? 'app-wrap' : 'page-wrap px-4 sm:px-10',
        )}
      >
        <Link
          to={ROUTES.home}
          className="inline-flex min-h-[44px] items-center rounded-sm outline-current focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <Wordmark on={bar} className="text-[25px] sm:text-[27px]" />
        </Link>

        {pathname === ROUTES.home && !signedIn && (
          <Link to={ROUTES.auth} className={cn(LINK, 'underline')}>
            Essayer la démo
          </Link>
        )}
        {signedIn && (
          // On a phone: the tab bar, and the end of the settings.
          <nav
            aria-label="Navigation principale"
            className="hidden items-center gap-8 md:flex"
          >
            {NAV_PAGES.map((entry) => {
              const inside = isInside(entry, pathname)
              return (
                <Link
                  key={entry.to}
                  to={entry.to}
                  aria-current={inside ? 'true' : undefined}
                  className={cn(LINK, inside && 'underline decoration-[3px]')}
                >
                  {entry.label}
                </Link>
              )
            })}
            <LogoutButton
              variant="secondary"
              link
              className={cn(LINK, 'h-auto border-0 p-0 text-current')}
            >
              Se déconnecter
            </LogoutButton>
          </nav>
        )}
      </div>
    </header>
  )
}
