import { noteControllerCreate } from '@temply/api-client'
import { Button, Line, LineInput } from '@temply/ui'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'

const MAX_LENGTH = 2000

export function NewNoteLine({ onAdded }: { onAdded: () => Promise<void> }) {
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const ready = text.trim() !== ''

  async function add(event: FormEvent) {
    event.preventDefault()
    if (!ready || saving) return
    setSaving(true)
    const { data } = await noteControllerCreate({
      body: { text: text.trim() },
      throwOnError: false,
    })
    if (data) {
      setText('')
      await onAdded()
    } else toast.error('La note n’a pas été ajoutée')
    setSaving(false)
  }

  return (
    <form onSubmit={add}>
      <Line
        label="Nouvelle note"
        action={
          <Button
            type="submit"
            size="xl"
            loading={saving}
            disabled={!ready}
            className="bg-foreground text-background hover:bg-foreground/85"
          >
            Ajouter
          </Button>
        }
      >
        <LineInput
          aria-label="Nouvelle note"
          placeholder="Une idée"
          maxLength={MAX_LENGTH}
          value={text}
          onChange={({ target }) => setText(target.value)}
        />
      </Line>
    </form>
  )
}
