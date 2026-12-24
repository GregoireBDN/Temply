import type { ComponentProps } from 'react'
import { Field, FieldError, FieldLabel, Input, PasswordInput } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'

interface BandFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  id: string
  label: string
  error?: string | undefined
}

/**
 * The label stays inside the field, and the error comes next to it: nothing
 * moves when it shows.
 */
export function BandField({
  label,
  error,
  type,
  id,
  ...input
}: BandFieldProps) {
  const props = {
    id,
    'aria-invalid': !!error,
    'aria-describedby': error ? `${id}-error` : undefined,
    className:
      'bg-card dark:bg-card h-[64px] rounded-xl border-transparent pt-6 pb-1 text-[18px] md:text-[18px]',
    ...input,
  }
  return (
    <Field data-invalid={!!error} className="relative">
      {type === 'password' ? (
        <PasswordInput {...props} />
      ) : (
        <Input type={type} {...props} />
      )}
      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 top-[8px] z-1 flex w-auto! items-baseline justify-between gap-3 px-3',
          // Clear of the eye.
          type === 'password' && 'pr-10',
        )}
      >
        <FieldLabel
          htmlFor={id}
          className="text-muted-foreground my-0 block min-w-0 truncate text-[14px] leading-[18px] font-normal"
        >
          {label}
        </FieldLabel>
        {error && (
          <FieldError
            id={`${id}-error`}
            className="mt-0 shrink-0 text-[14px] leading-[18px] font-medium"
          >
            {error}
          </FieldError>
        )}
      </div>
    </Field>
  )
}
