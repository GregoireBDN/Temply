import * as React from 'react'

import { useIsMobile } from '../hooks/use-mobile'
import { Button } from './button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog'
import { SheetContent } from './sheet'

type ConfirmVariant = 'primary' | 'danger' | 'warning' | 'success'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void | Promise<void>
  /** Titre du dialog */
  title?: string
  /** Description / message d'avertissement */
  description?: string
  /** Texte du bouton de confirmation */
  confirmLabel?: string
  /** Texte du bouton d'annulation */
  cancelLabel?: string
  /** Couleur du bouton de confirmation */
  variant?: ConfirmVariant
  /** État de chargement du bouton de confirmation */
  loading?: boolean
  /** Élément déclencheur (optionnel — si absent, utiliser open/onOpenChange manuellement) */
  trigger?: React.ReactNode
}

/** Asks before a step that matters: a dialog, or on a phone a bottom sheet. */
export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  title = 'Êtes-vous sûr ?',
  description = 'Cette action ne peut pas être annulée.',
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  variant = 'primary',
  loading = false,
  trigger,
}: ConfirmDialogProps) {
  const isMobile = useIsMobile()
  const question = (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>
      <DialogFooter
        className={
          isMobile ? 'mx-0 mb-0 border-t-0 bg-transparent px-0' : undefined
        }
      >
        <DialogClose asChild>
          <Button
            variant="secondary"
            outline
            disabled={loading}
            size={isMobile ? 'lg' : 'default'}
          >
            {cancelLabel}
          </Button>
        </DialogClose>
        <Button
          variant={variant}
          loading={loading}
          onClick={onConfirm}
          size={isMobile ? 'lg' : 'default'}
        >
          {confirmLabel}
        </Button>
      </DialogFooter>
    </>
  )
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      {isMobile ? (
        <SheetContent side="bottom">
          <div className="space-y-4 px-4 pt-[36px]">{question}</div>
        </SheetContent>
      ) : (
        <DialogContent showCloseButton={false}>{question}</DialogContent>
      )}
    </Dialog>
  )
}
