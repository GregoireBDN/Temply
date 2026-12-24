import { Button } from '@temply/ui'
import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { SEARCH_MAX_LENGTH } from './note-search'

const TYPING_MS = 250

/** Takes the place of the tabs while searching; sent once the typing stops. */
export function NoteSearchField({
  value,
  onChange,
  onClose,
}: {
  value: string
  onChange: (value: string) => void
  onClose: () => void
}) {
  const [text, setText] = useState(value)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  function type(next: string) {
    setText(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => onChange(next.trim()), TYPING_MS)
  }

  return (
    <div className="flex h-[52px] items-center gap-[10px] rounded-[13px] bg-card pr-[4px] pl-[14px] ring-2 ring-primary">
      <SearchIcon size={21} aria-hidden className="shrink-0" />
      <input
        type="search"
        // Opened by a tap on the magnifier: the next thing is to type.
        autoFocus
        aria-label="Chercher une note"
        placeholder="Chercher"
        maxLength={SEARCH_MAX_LENGTH}
        enterKeyHint="search"
        value={text}
        onChange={({ target }) => type(target.value)}
        onKeyDown={({ key }) => key === 'Escape' && onClose()}
        className="h-full min-w-0 flex-1 bg-transparent text-[19px] outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
      <Button
        variant="secondary"
        ghost
        iconOnly
        aria-label="Fermer la recherche"
        onClick={onClose}
        className="size-[44px]"
      >
        <XIcon className="size-[21px]" />
      </Button>
    </div>
  )
}
