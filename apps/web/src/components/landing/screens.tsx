import { Button, Switch } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'
import { Wordmark } from '../Wordmark'

/** Sample data of the pictures. */
const CODE = '482915'
/** How many digits the phone already has. */
const TYPED = 4
const DEVICES = [
  { name: 'Safari sur iPhone', used: 'Cet appareil' },
  { name: 'Chrome sur macOS', used: '23 déc., 18:42' },
  { name: 'Firefox sur Windows', used: '19 déc., 09:15' },
]
const KINDS = ['Nouvelle connexion', 'Sécurité du compte']

const lifted = 'shadow-[0_24px_60px_-20px_rgb(0_0_0/0.45)]'
const plate =
  'bg-card text-card-foreground overflow-hidden rounded-xl text-[15px] leading-snug'

function EmailScreen({
  name,
  className,
}: {
  name: string
  className?: string
}) {
  return (
    <div className={cn(plate, 'p-6', className)}>
      <Wordmark name={name} className="text-[22px]" />
      <p className="mt-5 text-[22px] font-semibold tracking-tight">
        Confirmez votre email
      </p>
      <p className="bg-muted mt-4 rounded-lg py-3 text-center text-[32px] font-semibold tracking-[0.18em] tabular-nums">
        {CODE}
      </p>
      <Button size="xl" className="mt-4 h-11 text-[16px]">
        Confirmer
      </Button>
    </div>
  )
}

function DevicesScreen() {
  return (
    <div className={cn(plate, 'p-6')}>
      <p className="text-[20px] font-semibold tracking-tight">Appareils</p>
      <ul className="divide-border mt-2 divide-y">
        {DEVICES.map(({ name, used }, index) => (
          <li key={name} className="flex items-center gap-3 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{name}</span>
              <span className="text-muted-foreground block text-[14px]">
                {used}
              </span>
            </span>
            {index > 0 && (
              <Button
                variant="secondary"
                size="sm"
                className="h-9 px-3 text-[14px]"
              >
                Déconnecter
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function NotificationsScreen() {
  return (
    <div className={cn(plate, 'p-6')}>
      <p className="text-[20px] font-semibold tracking-tight">Notifications</p>
      <ul className="divide-border mt-2 divide-y">
        {KINDS.map((kind) => (
          <li key={kind} className="flex items-center gap-4 py-4">
            <span className="flex-1 font-medium">{kind}</span>
            <Switch aria-label={kind} defaultChecked />
          </li>
        ))}
        <li className="flex items-center gap-4 pt-4">
          <span className="flex-1 font-medium">Heures calmes</span>
          <span className="text-muted-foreground tabular-nums">
            22:00 à 08:00
          </span>
        </li>
      </ul>
    </div>
  )
}

/** The mobile app asking for the code of the email. */
function PhoneScreen({
  name,
  className,
}: {
  name: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'bg-foreground w-[290px] rounded-[46px] p-[9px] dark:bg-[color-mix(in_oklab,var(--foreground)_30%,var(--background))]',
        className,
      )}
    >
      <div className="bg-background text-foreground flex h-[590px] flex-col overflow-hidden rounded-[38px] text-[15px]">
        <div className="flex items-center justify-between px-7 pt-4 text-[14px] font-semibold tabular-nums">
          9:41
          <span className="h-6 w-20 rounded-full bg-black" />
          <span className="border-foreground h-3 w-6 rounded-[4px] border-2" />
        </div>
        <div className="flex-1 px-5 pt-10">
          <Wordmark name={name} className="text-[26px]" />
          <p className="mt-8 text-[24px] leading-tight font-bold tracking-tight">
            Entrez le code reçu
          </p>
          <p className="text-muted-foreground mt-2">camille@exemple.fr</p>
          <div className="mt-5">
            <div className="border-input divide-input flex divide-x rounded-lg border text-[20px] tabular-nums">
              {Array.from(CODE, (digit, index) => (
                <span
                  key={index}
                  className="grid h-12 flex-1 place-items-center"
                >
                  {index < TYPED && digit}
                </span>
              ))}
            </div>
          </div>
          <Button fullWidth size="xl" className="mt-5 h-12 text-[16px]">
            Continuer
          </Button>
        </div>
      </div>
    </div>
  )
}

/** The named app on the web, by email and on the phone: a picture, not a menu. */
export function Screens({ name }: { name: string }) {
  return (
    <div
      inert
      className="bg-primary relative min-h-[180px] flex-1 overflow-hidden transition-colors duration-300 motion-reduce:transition-none sm:min-h-[600px]"
    >
      <div className="page-wrap relative h-full px-4 sm:px-10">
        <div
          className={cn(
            'bg-background absolute top-10 left-10 hidden w-[720px] rounded-xl p-6 lg:block',
            lifted,
          )}
        >
          <div className="flex items-center justify-between pb-5">
            <Wordmark name={name} className="text-[28px]" />
            <span className="text-muted-foreground text-[15px]">Réglages</span>
          </div>
          <div className="grid grid-cols-2 items-start gap-5">
            <DevicesScreen />
            <NotificationsScreen />
          </div>
        </div>
        <EmailScreen
          name={name}
          className={cn(
            'absolute top-28 left-[calc(50%+60px)] hidden w-[330px] xl:block',
            lifted,
          )}
        />
        <PhoneScreen
          name={name}
          className={cn(
            'absolute top-6 left-1/2 -translate-x-1/2 sm:top-10 lg:right-10 lg:left-auto lg:translate-x-0',
            lifted,
          )}
        />
      </div>
    </div>
  )
}
