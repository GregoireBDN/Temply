import { profileControllerUpdate } from '@temply/api-client'
import { Line, LineAction, LineInput } from '@temply/ui'
import { useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { toast } from 'sonner'

/** The name, changed where it stands. */
export function NameLine({
  name,
  onSaved,
}: {
  name: string
  onSaved: () => Promise<void>
}) {
  /** What is being typed; `undefined` when the name is only read. */
  const [draft, setDraft] = useState<string>()
  const [saving, setSaving] = useState(false)
  const typed = draft?.trim()

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!typed || saving) return
    if (typed === name) return setDraft(undefined)
    setSaving(true)
    const { error } = await profileControllerUpdate({
      body: { name: typed },
      throwOnError: false,
    })
    if (error) toast.error('Le nom n’a pas été enregistré')
    else {
      await onSaved()
      setDraft(undefined)
    }
    setSaving(false)
  }

  if (draft === undefined)
    return (
      <Line
        label="Nom"
        action={
          <LineAction onClick={() => setDraft(name)}>Modifier</LineAction>
        }
      >
        {name}
      </Line>
    )
  return (
    <form onSubmit={save}>
      <Line
        label="Nom"
        action={
          <LineAction type="submit" loading={saving} disabled={!typed}>
            Enregistrer
          </LineAction>
        }
      >
        <LineInput
          aria-label="Nom"
          autoComplete="name"
          autoFocus
          value={draft}
          onChange={({ target }) => setDraft(target.value)}
          onKeyDown={({ key }: KeyboardEvent) =>
            key === 'Escape' && setDraft(undefined)
          }
        />
      </Line>
    </form>
  )
}
