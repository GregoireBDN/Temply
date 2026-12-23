import { TanStackDevtools } from '@tanstack/react-devtools'
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { Toaster } from '@temply/ui'
import { AppTabBar } from '../components/app-nav'
import { IdentityDialog } from '../components/auth'
import Header from '../components/Header'
import NotFound from '../components/NotFound'
import { ServiceWorker } from '../components/ServiceWorker'
import { AnalyticsProvider } from '../lib/analytics'
import { AuthProvider } from '../lib/auth-context'
import { pwaLinks, pwaMeta } from '../lib/pwa/head'

import appCss from '../globals.css?url'

/** Toasts rise above the tab bar. */
const TOAST_CLEARANCE = 'calc(72px + env(safe-area-inset-bottom))'

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();`

export const Route = createRootRoute({
  // Pages carry the user's data: neither the browser nor a proxy keeps them.
  headers: () => ({ 'cache-control': 'private, no-store' }),
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1, viewport-fit=cover',
      },
      {
        title: 'Temply',
      },
      ...pwaMeta,
    ],
    links: [
      {
        rel: 'icon',
        type: 'image/svg+xml',
        href: '/logo.svg',
      },
      {
        rel: 'icon',
        type: 'image/svg+xml',
        href: '/logo-dark.svg',
        media: '(prefers-color-scheme: dark)',
      },
      {
        rel: 'stylesheet',
        href: appCss,
      },
      ...pwaLinks,
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="flex min-h-svh flex-col font-sans antialiased [overflow-wrap:anywhere]">
        <AnalyticsProvider>
          <AuthProvider>
            <Header />
            {children}
            <AppTabBar />
            <IdentityDialog />
            <Toaster mobileOffset={{ bottom: TOAST_CLEARANCE }} />
            <ServiceWorker />
            <TanStackDevtools
              config={{
                position: 'bottom-right',
              }}
              plugins={[
                {
                  name: 'Tanstack Router',
                  render: <TanStackRouterDevtoolsPanel />,
                },
              ]}
            />
            <Scripts />
          </AuthProvider>
        </AnalyticsProvider>
      </body>
    </html>
  )
}
