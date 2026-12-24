import type { NoteDto } from '@temply/api-client'
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  SheetContent,
  Textarea,
  useIsMobile,
} from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'
import { useState } from 'react'
import type { FormEvent } from 'react'

const MAX_LENGTH = 2000

/**
 * Writes a new note, or changes the one given: a window on a computer, on a
 * phone a panel from the bottom, in reach of the thumb.
 */
export function NoteDialog({
  note,
  onClose,
  onSave,
  onErase,
}: {
  note?: NoteDto
  onClose: () => void
  /** Tells whether it was saved: what was typed stays when it was not. */
  onSave: (text: string) => Promise<boolean>
  onErase: () => void
}) {
  const [text, setText] = useState(note?.text ?? '')
  const [saving, setSaving] = useState(false)
  const isMobile = useIsMobile()
  const ready = text.trim() !== '' && text.trim() !== note?.text

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!ready || saving) return
    setSaving(true)
    if (await onSave(text.trim())) onClose()
    else setSaving(false)
  }

  const form = (
    <form
      onSubmit={save}
      className={cn('grid gap-[16px]', isMobile && 'px-4 pt-[36px] pb-4')}
    >
      <DialogTitle className="text-[22px] font-semibold">
        {note ? 'Note' : 'Nouvelle note'}
      </DialogTitle>
      <Textarea
        aria-label="Texte de la note"
        autoFocus
        maxLength={MAX_LENGTH}
        value={text}
        onChange={({ target }) => setText(target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey))
            void save(event)
        }}
        className="max-h-[40svh] min-h-[120px] rounded-[14px] text-[19px]"
      />
      <div className="flex justify-end gap-[8px]">
        {note && (
          <Button
            variant="danger"
            ghost
            size="xl"
            onClick={onErase}
            className="mr-auto h-[48px]"
          >
            Effacer
          </Button>
        )}
        <Button
          type="submit"
          size="xl"
          loading={saving}
          disabled={!ready}
          className={cn('h-[48px]', !note && 'max-md:w-full')}
        >
          {note ? 'Enregistrer' : 'Ajouter'}
        </Button>
      </div>
    </form>
  )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      {isMobile ? (
        <SheetContent side="bottom" aria-describedby={undefined}>
          {form}
        </SheetContent>
      ) : (
        <DialogContent
          aria-describedby={undefined}
          className="rounded-[20px] p-[20px] sm:max-w-[520px]"
        >
          {form}
        </DialogContent>
      )}
    </Dialog>
  )
}
