import { cn } from '@temply/ui/lib/utils'
import { Wordmark } from '../Wordmark'
import { FIRST_NAME, cleanName } from './names'

const NAME_MAX = 14
/** Below this width, in lowercase letters, the name stops growing. */
const NARROWEST = 4
/** Font size for one letter to fill the page, in % of its width. */
const FULL_WIDTH = 150
const WIDTHS = { wide: 1.65, capital: 1.25, other: 1 }

/** How many ordinary lowercase letters the name is as wide as. */
function lettersWide(name: string) {
  const widths = Array.from(name, (letter) => {
    if (/[MWmw]/.test(letter)) return WIDTHS.wide
    return /\p{Lu}/u.test(letter) ? WIDTHS.capital : WIDTHS.other
  })
  return Math.max(
    NARROWEST,
    widths.reduce((sum, width) => sum + width, 0),
  )
}

/** A text field written like the wordmark, as large as the page allows. */
export function NameField({
  name,
  onChange,
}: {
  name: string
  onChange: (name: string) => void
}) {
  const shown = name || FIRST_NAME
  return (
    <label className="[container-type:inline-size] flex h-[32vw] cursor-text items-end sm:h-[min(381px,41svh)]">
      <span
        className="relative inline-grid"
        style={{ fontSize: `min(300px, 32svh, ${FULL_WIDTH / lettersWide(shown)}cqw)` }}
      >
        <span aria-hidden className="flex">
          <Wordmark
            name={shown}
            className={cn('pb-[0.12em]', !name && 'opacity-30')}
          />
        </span>
        <input
          aria-label="Nom de votre app"
          value={name}
          maxLength={NAME_MAX}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          spellCheck={false}
          onChange={(event) => onChange(cleanName(event.target.value))}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
          className="peer caret-foreground selection:bg-primary/25 absolute inset-0 w-[calc(100%+0.2em)] bg-transparent pb-[0.27em] leading-none font-bold tracking-normal text-transparent outline-none selection:text-transparent"
        />
        {/* Says that the name can be changed, until the real caret does. */}
        <span
          aria-hidden
          className="bg-foreground absolute top-[0.08em] -right-[0.02em] h-[0.8em] w-[max(2px,0.02em)] peer-focus:hidden"
        />
      </span>
    </label>
  )
}
