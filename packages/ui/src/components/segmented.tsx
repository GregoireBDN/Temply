import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui'

import { cn } from '../lib/utils'

type SegmentedProps<T extends string> = {
  /** For screen readers: what the choice is about. */
  label: string
  value: T
  /** `count` says how many there are behind each choice. */
  options: readonly { value: T; label: string; count?: number }[]
  onChange: (value: T) => void
  className?: string
}

/** One choice among two to four short labels, all in sight. */
function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: SegmentedProps<T>) {
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      data-slot="segmented"
      aria-label={label}
      value={value}
      // Empty when the chosen one is pressed again: one is always chosen.
      onValueChange={(next) => next && onChange(next as T)}
      className={cn('flex rounded-[13px] bg-muted p-[4px]', className)}
    >
      {options.map((option) => (
        <ToggleGroupPrimitive.Item
          key={option.value}
          value={option.value}
          className="group/segment flex min-h-[44px] min-w-0 flex-1 cursor-pointer items-center justify-center gap-[7px] rounded-[10px] px-[8px] text-[17px] font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm dark:data-[state=on]:bg-input"
        >
          <span className="truncate">{option.label}</span>{' '}
          {option.count !== undefined && (
            <span className="text-[15px] font-semibold tabular-nums group-data-[state=on]/segment:text-primary">
              {option.count}
            </span>
          )}
        </ToggleGroupPrimitive.Item>
      ))}
    </ToggleGroupPrimitive.Root>
  )
}

export { Segmented, type SegmentedProps }
