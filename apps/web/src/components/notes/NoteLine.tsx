import type { NoteDto } from '@temply/api-client'
import { Checkbox, Line, LineAction } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'
import { noteDay } from './note-day'

/** From here, a note is a text to read, no longer a title. */
const LONG = 90

export function NoteLine({
  note,
  onTick,
  onErase,
}: {
  note: NoteDto
  onTick: (done: boolean) => Promise<void>
  onErase: () => void
}) {
  const done = note.doneAt !== null
  return (
    <Line
      label={noteDay(note.createdAt)}
      action={
        <LineAction aria-label={`Effacer « ${note.text} »`} onClick={onErase}>
          Effacer
        </LineAction>
      }
    >
      <div className="flex items-center gap-4">
        <Checkbox
          aria-label={`Faite : ${note.text}`}
          checked={done}
          onCheckedChange={(checked) => void onTick(checked === true)}
          className="size-6 rounded-md border-2 border-muted-foreground sm:size-7 [&_svg]:size-5"
        />
        <p
          className={cn(
            'min-w-0 whitespace-pre-line',
            note.text.length > LONG &&
              'text-[17px] leading-normal font-normal tracking-normal sm:text-[19px]',
            done && 'text-muted-foreground line-through decoration-2',
          )}
        >
          {note.text}
        </p>
      </div>
    </Line>
  )
}
