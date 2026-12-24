import type { NoteDto } from '@temply/api-client'
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Textarea,
} from '@temply/ui'
import { useState } from 'react'
import type { FormEvent } from 'react'

const MAX_LENGTH = 2000

/** Writes a new note, or changes the one given. */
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
  const ready = text.trim() !== '' && text.trim() !== note?.text

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!ready || saving) return
    setSaving(true)
    if (await onSave(text.trim())) onClose()
    else setSaving(false)
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        // At the top of a phone, clear of its keyboard.
        className="rounded-[20px] p-[20px] max-sm:top-[16px] max-sm:translate-y-0 sm:max-w-[520px]"
      >
        <form onSubmit={save} className="grid gap-[16px]">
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
              className="h-[48px]"
            >
              {note ? 'Enregistrer' : 'Ajouter'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
