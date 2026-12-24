import { cn } from '@temply/ui/lib/utils'
import { LOOKS } from './looks'

export function LookPicker({
  look,
  onChange,
}: {
  look: number
  onChange: (look: number) => void
}) {
  return (
    <fieldset className="-ml-2 flex">
      <legend className="sr-only">Couleur de votre app</legend>
      {LOOKS.map(({ label, swatch }, index) => (
        <label
          key={label}
          title={label}
          className="grid size-12 cursor-pointer place-items-center"
        >
          <input
            type="radio"
            name="look"
            aria-label={label}
            checked={look === index}
            onChange={() => onChange(index)}
            className="peer sr-only"
          />
          <span
            className={cn(
              'ring-offset-background peer-checked:ring-foreground peer-focus-visible:outline-ring size-8 rounded-md ring-offset-3 outline-offset-6 peer-checked:ring-2 peer-focus-visible:outline-2',
              swatch,
            )}
          />
        </label>
      ))}
    </fieldset>
  )
}
