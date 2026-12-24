import { useEffect, useState } from 'react'
import {
  Command,
  FIRST_NAME,
  LOOKS,
  LookPicker,
  NameField,
  REPOSITORY,
  Screens,
  renamed,
} from './landing'

/**
 * The visitor names their app, and sees it exist. On a phone, only the first
 * section: the page fits on one screen.
 */
export default function LandingPage() {
  const [name, setName] = useState(FIRST_NAME)
  const [look, setLook] = useState(0)
  const app = name.trim() || FIRST_NAME

  // On the body, so that the header takes the colour too.
  useEffect(() => {
    const theme = LOOKS[look]?.theme.split(' ').filter(Boolean) ?? []
    document.body.classList.add(...theme)
    return () => document.body.classList.remove(...theme)
  }, [look])

  return (
    <main className="bg-background text-foreground flex flex-1 flex-col overflow-x-clip transition-colors duration-300 motion-reduce:transition-none">
      <section className="flex flex-1 flex-col">
        <div className="page-wrap px-4 pt-6 sm:px-10 sm:pt-8">
          <h1 className="max-w-[24ch] text-[24px] leading-[1.15] font-semibold tracking-tight sm:max-w-none sm:text-[34px]">
            Nommez votre app. Ses fondations sont déjà posées.
          </h1>
          <div className="mt-3">
            <NameField name={name} onChange={setName} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-6 gap-y-3 pb-6 sm:pb-8">
            <LookPicker look={look} onChange={setLook} />
            <Command name={app} />
            <p className="text-muted-foreground max-w-[60ch] text-[16px] leading-snug">
              La démo, c’est l’app que vous recevez avant d’y mettre votre idée.
              Connectez-vous pour voir ses réglages, ses appareils et ses
              notifications.
            </p>
          </div>
        </div>
        <Screens name={app} />
      </section>

      <section className="page-wrap hidden px-10 pt-28 pb-24 sm:block">
        <h2 className="max-w-[20ch] text-[52px] leading-[1.05] font-semibold tracking-[-0.03em] text-balance">
          Une commande l’écrit partout où il faut.
        </h2>
        <dl className="mt-14">
          {renamed(app).map(({ place, value }) => (
            <div
              key={place}
              className="border-border grid grid-cols-[2fr_3fr] items-baseline gap-8 border-t py-5"
            >
              <dt className="text-muted-foreground text-[19px]">{place}</dt>
              <dd className="truncate text-[34px] font-semibold tracking-tight">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-primary text-primary-foreground hidden py-28 sm:block">
        <div className="page-wrap space-y-10 px-10 text-[46px] leading-[1.2] font-semibold tracking-[-0.025em]">
          <p className="max-w-[30ch]">
            On s’y connecte avec un mot de passe, Google, Apple ou une passkey.
            Elle envoie ses emails et ses notifications. Elle existe sur le web,
            l’iPhone et Android. Chacun n’y voit que ses données.
          </p>
          <p className="max-w-[30ch]">
            Il vous reste à dire ce que fait {app}.
          </p>
          <a
            href={REPOSITORY}
            className="inline-flex min-h-11 items-center text-[19px] font-medium tracking-normal underline decoration-2 underline-offset-6"
          >
            Voir le code sur GitHub
          </a>
        </div>
      </section>
    </main>
  )
}
