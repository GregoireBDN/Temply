import type { NoteSummaryDto } from '@temply/api-client'
import { Segmented } from '@temply/ui'
import { NoteSearchField } from './NoteSearchField'
import type { NoteSearch } from './note-search'

/** The two tabs, or the search in their place. */
export function NoteTools({
  search: { search, state },
  summary,
  searching,
  onSearch,
  onClose,
}: {
  search: NoteSearch
  summary?: NoteSummaryDto
  searching: boolean
  onSearch: (search: NoteSearch) => void
  onClose: () => void
}) {
  if (searching || search)
    return (
      <NoteSearchField
        value={search ?? ''}
        onChange={(next) => onSearch({ search: next || undefined, state })}
        onClose={() => {
          onClose()
          onSearch({ state })
        }}
      />
    )
  return (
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
  )
}
