import {
  noteControllerCreate,
  noteControllerList,
  noteControllerRemove,
} from '@temply/api-client'
import type { NoteDto } from '@temply/api-client'
import {
  Button,
  ConfirmDialog,
  ErrorState,
  Line,
  LineAction,
  LineInput,
  Skeleton,
} from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'
import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { toast } from 'sonner'
import { noteDay } from './note-day'

const MAX_LENGTH = 2000
/** From here, a note is a text to read, no longer a title. */
const LONG = 90

/**
 * The example of a list of private rows, with its four states. An app replaces
 * it by what it is about, with the `note` module of the API.
 */
export function NoteLines() {
  const [notes, setNotes] = useState<NoteDto[]>()
  const [failed, setFailed] = useState(false)
  const [removing, setRemoving] = useState<NoteDto>()

  const load = useCallback(async () => {
    const { data } = await noteControllerList({ throwOnError: false })
    if (data) setNotes(data)
    setFailed(!data)
  }, [])
  useEffect(() => void load(), [load])

  async function remove({ id }: NoteDto) {
    const { response } = await noteControllerRemove({
      path: { id },
      throwOnError: false,
    })
    setRemoving(undefined)
    if (!response?.ok) toast.error('La note n’a pas été effacée')
    await load()
  }

  if (failed && !notes)
    return (
      <ErrorState
        title="Notes indisponibles"
        action={
          <Button variant="secondary" onClick={load}>
            Réessayer
          </Button>
        }
      />
    )
  return (
    <>
      <NewNoteLine onAdded={load} />
      {!notes && (
        <Line label={<Skeleton className="h-5 w-24" />} aria-hidden>
          <Skeleton className="h-7 w-3/5" />
        </Line>
      )}
      {notes?.map((note) => (
        <Line
          key={note.id}
          label={noteDay(note.createdAt)}
          action={
            <LineAction
              aria-label={`Effacer « ${note.text} »`}
              onClick={() => setRemoving(note)}
            >
              Effacer
            </LineAction>
          }
        >
          <p
            className={cn(
              'whitespace-pre-line',
              note.text.length > LONG &&
                'text-[17px] leading-normal font-normal tracking-normal sm:text-[19px]',
            )}
          >
            {note.text}
          </p>
        </Line>
      ))}
      <ConfirmDialog
        open={removing !== undefined}
        onOpenChange={(open) => !open && setRemoving(undefined)}
        onConfirm={() => removing && remove(removing)}
        title="Effacer cette note ?"
        description=""
        confirmLabel="Effacer"
        variant="danger"
      />
    </>
  )
}

function NewNoteLine({ onAdded }: { onAdded: () => Promise<void> }) {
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
