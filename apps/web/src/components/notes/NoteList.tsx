import type { NoteDto } from '@temply/api-client'
import { Button, ConfirmDialog, Segmented } from '@temply/ui'
import { PlusIcon, SearchIcon } from 'lucide-react'
import { useState } from 'react'
import { Screen } from '#/components/Screen'
import { NoteDays } from './NoteDays'
import { NoteDialog } from './NoteDialog'
import { NoteSearchField } from './NoteSearchField'
import type { NoteSearch } from './note-search'
import { useNoteSummary } from './use-note-summary'
import { useNotes } from './use-notes'

const counted = (total: number) =>
  total > 1 ? `${total} notes` : total === 1 ? '1 note' : 'Aucune note'

const round = 'size-[44px] rounded-full'

/**
 * The example of a whole list: add, search, tick off, change, erase, read the
 * rest. An app copies it for what it is about, with the API's `note`.
 */
export function NoteList({
  search,
  onSearch,
}: {
  search: NoteSearch
  onSearch: (search: NoteSearch) => void
}) {
  const { summary, reload: count } = useNoteSummary()
  const notes = useNotes(search, count)
  const [searching, setSearching] = useState(false)
  const [open, setOpen] = useState<NoteDto | 'new'>()
  const [erasing, setErasing] = useState<NoteDto>()
  const { items, total, busy, failed } = notes
  const { search: words, state } = search

  return (
    <>
      <Screen
        title="Notes"
        action={
          <div className="flex gap-[8px]">
            <Button
              variant="secondary"
              iconOnly
              aria-label="Chercher"
              onClick={() => setSearching(true)}
              className={`${round} bg-card shadow-sm hover:bg-muted`}
            >
              <SearchIcon className="size-[21px]" />
            </Button>
            <Button
              iconOnly
              aria-label="Nouvelle note"
              onClick={() => setOpen('new')}
              className={round}
            >
              <PlusIcon className="size-[24px]" />
            </Button>
          </div>
        }
      >
        <div>
          <p role="status" className="sr-only">
            {items && !busy && !failed ? counted(total) : ''}
          </p>
          {searching || words ? (
            <NoteSearchField
              value={words ?? ''}
              onChange={(next) =>
                onSearch({ search: next || undefined, state })
              }
              onClose={() => {
                setSearching(false)
                onSearch({ state })
              }}
            />
          ) : (
            <Segmented
              label="Notes à montrer"
              value={state ?? 'open'}
              options={[
                { value: 'open', label: 'À faire', count: summary?.open },
                { value: 'done', label: 'Faites', count: summary?.done },
              ]}
              onChange={(next) =>
                onSearch({ state: next === 'done' ? next : undefined })
              }
            />
          )}
          <NoteDays
            notes={notes}
            date={state === 'done' && !words ? 'doneAt' : 'createdAt'}
            empty={
              words
                ? 'Aucune note trouvée'
                : state
                  ? 'Aucune note faite'
                  : 'Rien à faire'
            }
            onOpen={setOpen}
          />
          {items && items.length < total && !failed && (
            <div className="flex justify-center pt-[20px]">
              <Button
                variant="secondary"
                size="xl"
                loading={busy}
                onClick={notes.more}
              >
                Afficher la suite
              </Button>
            </div>
          )}
        </div>
      </Screen>
      {open && (
        <NoteDialog
          note={open === 'new' ? undefined : open}
          onClose={() => setOpen(undefined)}
          onSave={(text) =>
            notes.write(text, open === 'new' ? undefined : open)
          }
          onErase={() => {
            if (open !== 'new') setErasing(open)
            setOpen(undefined)
          }}
        />
      )}
      <ConfirmDialog
        open={erasing !== undefined}
        onOpenChange={(next) => !next && setErasing(undefined)}
        onConfirm={async () => {
          if (erasing) await notes.remove(erasing)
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
