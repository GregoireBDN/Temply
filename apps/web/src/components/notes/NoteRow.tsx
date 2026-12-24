import type { NoteDto } from '@temply/api-client'
import { Checkbox } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'

/** The circle ticks the note off, its text opens it. */
export function NoteRow({
  note,
  onTick,
  onOpen,
}: {
  note: NoteDto
  onTick: (done: boolean) => Promise<void>
  onOpen: () => void
}) {
  const done = note.doneAt !== null
  return (
    <li className="flex items-center gap-[4px]">
      <Checkbox
        aria-label={`Faite : ${note.text}`}
        checked={done}
        onCheckedChange={(checked) => void onTick(checked === true)}
        className="ml-[16px] size-[26px] rounded-full border-2 border-muted-foreground/60 [&_svg]:size-[17px] [&_svg]:stroke-3"
      />
      <button
        type="button"
        aria-label={`Ouvrir : ${note.text}`}
        onClick={onOpen}
        className={cn(
          'min-h-[58px] min-w-0 flex-1 cursor-pointer rounded-[16px] px-[10px] py-[10px] text-left text-[19px] leading-snug outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset',
          done && 'text-muted-foreground line-through',
        )}
      >
        <span className="line-clamp-3 whitespace-pre-line">{note.text}</span>
      </button>
    </li>
  )
}
