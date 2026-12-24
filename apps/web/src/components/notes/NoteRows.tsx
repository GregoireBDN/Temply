import type { NoteDto } from '@temply/api-client'
import {
  Button,
  ConfirmDialog,
  ErrorState,
  Line,
  LineAction,
  Skeleton,
} from '@temply/ui'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { NoteLine } from './NoteLine'
import type { Notes } from './use-notes'

/** The notes of a list in its four states, one per line. */
export function NoteRows({ notes, empty }: { notes: Notes; empty: ReactNode }) {
  const { items, failed, reload, tick, remove } = notes
  const [erasing, setErasing] = useState<NoteDto>()

  if (failed && !items)
    return (
      <ErrorState
        title="Notes indisponibles"
        action={
          <Button variant="secondary" onClick={reload}>
            Réessayer
          </Button>
        }
      />
    )
  if (!items)
    return (
      <Line label={<Skeleton className="h-5 w-24" />} aria-hidden>
        <Skeleton className="h-7 w-3/5" />
      </Line>
    )
  if (items.length === 0 && !failed) return empty
  return (
    <>
      {failed && (
        <Line
          role="alert"
          label="Pas à jour"
          action={<LineAction onClick={reload}>Réessayer</LineAction>}
        >
          Notes indisponibles
        </Line>
      )}
      {items.map((note) => (
        <NoteLine
          key={note.id}
          note={note}
          onTick={(done) => tick(note, done)}
          onErase={() => setErasing(note)}
        />
      ))}
      <ConfirmDialog
        open={erasing !== undefined}
        onOpenChange={(open) => !open && setErasing(undefined)}
        onConfirm={async () => {
          if (erasing) await remove(erasing)
          setErasing(undefined)
        }}
        title="Effacer cette note ?"
        description=""
        confirmLabel="Effacer"
        variant="danger"
      />
    </>
  )
}
