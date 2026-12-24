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
 * The visitor names their app, and sees it exist.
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

      <section className="page-wrap px-4 pt-16 pb-14 sm:px-10 sm:pt-28 sm:pb-24">
        <h2 className="max-w-[20ch] text-[34px] leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-[52px]">
          Une commande l’écrit partout où il faut.
        </h2>
        <dl className="mt-8 sm:mt-14">
          {renamed(app).map(({ place, value }) => (
            <div
              key={place}
              className="border-border border-t py-4 sm:grid sm:grid-cols-[2fr_3fr] sm:items-baseline sm:gap-8 sm:py-5"
            >
              <dt className="text-muted-foreground text-[16px] sm:text-[19px]">
                {place}
              </dt>
              <dd className="truncate text-[24px] font-semibold tracking-tight sm:text-[34px]">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="bg-primary text-primary-foreground py-16 sm:py-28">
        <div className="page-wrap space-y-8 px-4 text-[27px] leading-[1.2] font-semibold tracking-[-0.025em] sm:space-y-10 sm:px-10 sm:text-[46px]">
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
