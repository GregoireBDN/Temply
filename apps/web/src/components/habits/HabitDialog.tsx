import type { HabitBoardDto, HabitDto } from '@temply/api-client'
import { Button, DialogTitle, Input } from '@temply/ui'
import { cn } from '@temply/ui/lib/utils'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { WritingPanel } from '#/components/WritingPanel'

const MAX_LENGTH = 60
const DAYS = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
]

/** Names a new habit, or changes the one given and its days of this week. */
export function HabitDialog({
  habit,
  today,
  onClose,
  onSave,
  onTick,
  onErase,
}: {
  habit?: HabitDto
  today: HabitBoardDto['today']
  onClose: () => void
  /** Tells whether it was saved: what was typed stays when it was not. */
  onSave: (name: string) => Promise<boolean>
  onTick: (day: number, kept: boolean) => void
  onErase: () => void
}) {
  const [name, setName] = useState(habit?.name ?? '')
  const [saving, setSaving] = useState(false)
  const ready = name.trim() !== '' && name.trim() !== habit?.name

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!ready || saving) return
    setSaving(true)
    if (await onSave(name.trim())) onClose()
    else setSaving(false)
  }

  return (
    <WritingPanel onClose={onClose} onSubmit={save} typing={!habit}>
      <DialogTitle className="text-[22px] font-semibold">
        {habit ? 'Habitude' : 'Nouvelle habitude'}
      </DialogTitle>
      <Input
        aria-label="Nom de l’habitude"
        autoFocus={!habit}
        maxLength={MAX_LENGTH}
        value={name}
        onChange={({ target }) => setName(target.value)}
        className="h-[52px] rounded-[14px] text-[19px]"
      />
      {habit && <Days week={habit.week} today={today} onTick={onTick} />}
      <div className="flex justify-end gap-[8px]">
        {habit && (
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
          className={cn('h-[48px]', !habit && 'max-md:w-full')}
        >
          {habit ? 'Enregistrer' : 'Ajouter'}
        </Button>
      </div>
    </WritingPanel>
  )
}

/** The week, to tick a day that was forgotten. */
function Days({
  week,
  today,
  onTick,
}: {
  week: boolean[]
  today: number
  onTick: (day: number, kept: boolean) => void
}) {
  return (
    <div role="group" aria-label="Cette semaine" className="flex gap-[4px]">
      {DAYS.map((day, i) => (
        <button
          key={day}
          type="button"
          aria-label={day}
          aria-pressed={week[i]}
          disabled={i > today}
          onClick={() => onTick(i, !week[i])}
          className={cn(
            'h-[48px] min-w-0 flex-1 cursor-pointer rounded-[14px] text-[17px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:opacity-40',
            week[i]
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-foreground',
          )}
        >
          {day[0]}
        </button>
      ))}
    </div>
  )
}
