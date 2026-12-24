import { Button, Line, Lines } from '@temply/ui'
import { NewNoteLine } from './NewNoteLine'
import type { NoteSearch } from './note-search'
import { NoteRows } from './NoteRows'
import { NoteTools } from './NoteTools'
import { useNotes } from './use-notes'

const counted = (total: number) =>
  total > 1 ? `${total} notes` : total === 1 ? '1 note' : 'Aucune note'

/**
 * The example of a whole list: add, search, filter, sort, tick off, erase, read
 * the rest. An app copies it for what it is about, with the API's `note`.
 */
export function NoteList({
  search,
  onSearch,
}: {
  search: NoteSearch
  onSearch: (change: NoteSearch) => void
}) {
  const notes = useNotes(search)
  const { items, total, busy, failed, more } = notes
  const narrowed = Boolean(search.search || search.state)

  return (
    <>
      <p role="status" className="sr-only">
        {items && !busy && !failed ? counted(total) : ''}
      </p>
      <Lines aria-busy={busy}>
        <NewNoteLine onAdded={notes.reload} />
        <NoteTools value={search} onChange={onSearch} />
        <NoteRows
          notes={notes}
          empty={
            <Line label="">
              <p className="text-muted-foreground">
                {narrowed ? 'Aucune note ne correspond' : 'Aucune note'}
              </p>
            </Line>
          }
        />
      </Lines>
      {items && items.length < total && !failed && (
        <div className="flex flex-wrap items-center justify-center gap-4 py-6">
          <span className="text-muted-foreground">
            {items.length} sur {total}
          </span>
          <Button variant="secondary" size="xl" loading={busy} onClick={more}>
            Afficher la suite
          </Button>
        </div>
      )}
    </>
  )
}
