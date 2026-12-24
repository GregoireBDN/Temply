import { Line, LineChoice, LineInput, LineSelect } from '@temply/ui'
import { useEffect, useRef, useState } from 'react'
import { SEARCH_MAX_LENGTH, SORTS, STATES } from './note-search'
import type { NoteSearch } from './note-search'

const TYPING_MS = 250

/** Search, filter and order, all kept in the address of the page. */
export function NoteTools({
  value,
  onChange,
}: {
  value: NoteSearch
  onChange: (change: NoteSearch) => void
}) {
  return (
    <div>
      <Line label="Chercher" className="pb-0 sm:min-h-0 sm:pt-5">
        <SearchInput
          value={value.search ?? ''}
          onChange={(search) => onChange({ search: search || undefined })}
        />
      </Line>
      <div className="flex flex-wrap items-center justify-between gap-x-2 pb-2 text-[16px] sm:pl-[calc(230px+--spacing(6))] sm:text-[19px]">
        <LineChoice
          value={value.state ?? 'all'}
          options={STATES}
          onChange={(state) =>
            onChange({ state: state === 'all' ? undefined : state })
          }
        />
        <LineSelect
          label="Trier"
          value={value.sort ?? 'newest'}
          options={SORTS}
          onChange={(sort) =>
            onChange({ sort: sort === 'newest' ? undefined : sort })
          }
        />
      </div>
    </div>
  )
}

function SearchInput({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const [text, setText] = useState(value)
  const sent = useRef(value)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  // The address changed by another way, such as the « Notes » tab.
  useEffect(() => {
    if (value === sent.current) return
    sent.current = value
    setText(value)
  }, [value])

  function type(next: string) {
    setText(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const search = next.trim()
      if (search === sent.current) return
      sent.current = search
      onChange(search)
    }, TYPING_MS)
  }

  return (
    <LineInput
      type="search"
      aria-label="Chercher une note"
      placeholder="Un mot"
      maxLength={SEARCH_MAX_LENGTH}
      enterKeyHint="search"
      value={text}
      onChange={({ target }) => type(target.value)}
    />
  )
}
