import { Link } from '@tanstack/react-router'
import {
  ArrowRightIcon,
  DatabaseIcon,
  PaletteIcon,
  ShieldCheckIcon,
  SparklesIcon,
  ZapIcon,
} from 'lucide-react'
import { Button } from '@temply/ui'
import { ROUTES } from '#/lib/routes'

const features = [
  {
    icon: ShieldCheckIcon,
    title: 'Auth intégrée',
    description:
      "JWT httpOnly, OAuth Google, inscription et connexion prêts à l'emploi. Sécurisé par défaut.",
  },
  {
    icon: ZapIcon,
    title: 'Stack moderne',
    description:
      'NestJS + Fastify côté API, React 19 + TanStack Start (SSR) côté web, Tailwind CSS v4.',
  },
  {
    icon: PaletteIcon,
    title: 'UI complète',
    description:
      'Bibliothèque de composants basée sur Radix UI — boutons, formulaires, overlays, thème clair/sombre.',
  },
  {
    icon: DatabaseIcon,
    title: 'Base de données',
    description:
      'Drizzle ORM + PostgreSQL avec migrations versionnées et schémas typés de bout en bout.',
  },
] as const

const stack = [
  'NestJS',
  'React 19',
  'TanStack Router',
  'TanStack Start',
  'Drizzle ORM',
  'PostgreSQL',
  'Tailwind CSS v4',
  'Radix UI',
  'Zod',
  'pnpm',
  'Turborepo',
]

/** On a phone, only the first section: the page fits on one screen. */
export default function LandingPage() {
  return (
    <main className="relative flex-1 overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 -top-32 -z-10 flex justify-center">
        <div
          className="bg-primary/25 size-[40rem] rounded-full blur-3xl animate-pulse"
          style={{ animationDuration: '6s' }}
        />
      </div>
      <div className="pointer-events-none absolute -top-10 right-0 -z-10">
        <div
          className="bg-info/20 size-[28rem] rounded-full blur-3xl animate-pulse"
          style={{ animationDuration: '8s', animationDelay: '1s' }}
        />
      </div>
      <div className="pointer-events-none absolute top-1/2 left-0 -z-10">
        <div
          className="bg-accent/30 size-[24rem] rounded-full blur-3xl animate-pulse"
          style={{ animationDuration: '7s', animationDelay: '2s' }}
        />
      </div>

      <section className="px-4 pt-14 pb-10 sm:pt-32 sm:pb-28">
        <div className="mx-auto max-w-3xl text-center">
          <div className="border-primary/20 bg-primary/5 text-primary mb-6 hidden items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium sm:inline-flex animate-in fade-in slide-in-from-bottom-3 duration-500">
            <SparklesIcon className="size-4" />
            Boilerplate full-stack moderne
          </div>

          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl animate-in fade-in slide-in-from-bottom-4 duration-700 delay-75">
            Démarrez votre projet
            <br />
            <span className="from-primary via-info to-primary bg-gradient-to-r bg-clip-text text-transparent bg-[length:200%_auto] animate-[shimmer_4s_linear_infinite]">
              full-stack en minutes
            </span>
          </h1>

          <p className="text-muted-foreground mx-auto mt-4 max-w-xl sm:mt-6 sm:text-lg animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150">
            Authentification, API, base de données et composants : tout est
            prêt.
          </p>

          <div className="mt-6 flex flex-col sm:mt-10 items-center justify-center gap-3 sm:flex-row animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
            <Button
              asChild
              size="xl"
              pill
              className="transition-transform hover:-translate-y-0.5"
            >
              <Link to={ROUTES.auth}>
                Créer un compte
                <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button
              asChild
              size="xl"
              variant="secondary"
              outline
              pill
              className="hidden transition-transform sm:inline-flex hover:-translate-y-0.5"
            >
              <Link to={ROUTES.auth}>Se connecter</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="border-border hidden border-t px-4 py-20 sm:block">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-12 text-center text-2xl font-bold tracking-tight animate-in fade-in slide-in-from-bottom-3 duration-500">
            Tout ce dont vous avez besoin
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, i) => (
              <div
                key={feature.title}
                className="group bg-card ring-foreground/10 hover:ring-primary/30 relative rounded-2xl p-6 ring-1 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg animate-in fade-in slide-in-from-bottom-6 duration-700"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className="bg-primary/10 text-primary mb-4 inline-flex size-10 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110">
                  <feature.icon className="size-5" />
                </div>
                <h3 className="mb-2 font-semibold">{feature.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-border hidden border-t px-4 py-16 sm:block">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-muted-foreground mb-6 text-sm font-medium tracking-widest uppercase">
            Stack technique
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {stack.map((tech, i) => (
              <span
                key={tech}
                className="bg-secondary text-secondary-foreground hover:bg-primary/10 hover:text-primary cursor-default rounded-full px-3 py-1 text-sm font-medium transition-all duration-200 hover:-translate-y-0.5 animate-in fade-in zoom-in-95 duration-500"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      <style>{`
        @keyframes shimmer {
          0% { background-position: 0% center; }
          100% { background-position: 200% center; }
        }
      `}</style>
    </main>
  )
}
