import { Link } from '@tanstack/react-router'
import { Line, LineAction } from '@temply/ui'
import { ROUTES } from '#/lib/routes'
import { NewNoteLine } from './NewNoteLine'
import { NoteRows } from './NoteRows'
import { useNotes } from './use-notes'

const SHOWN = 5

/** The last notes still to do, on the home page. */
export function RecentNotes() {
  const notes = useNotes({ state: 'open' })
  return (
    <>
      <NewNoteLine onAdded={notes.reload} />
      <NoteRows
        notes={{ ...notes, items: notes.items?.slice(0, SHOWN) }}
        empty={null}
      />
      {notes.total > SHOWN && (
        <Line
          label="À faire"
          action={
            <LineAction asChild>
              <Link to={ROUTES.notes} search={{ state: 'open' }}>
                Tout voir
              </Link>
            </LineAction>
          }
        >
          {notes.total} notes
        </Line>
      )}
    </>
  )
}
