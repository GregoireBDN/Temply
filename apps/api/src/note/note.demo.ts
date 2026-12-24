import { Injectable, type OnModuleInit } from '@nestjs/common'
import { DemoService } from '#/auth'
import { DatabaseService } from '#/database/database.service'
import { notesTable } from './note.schema'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

/** To do, with the days since each was written. */
const OPEN: [text: string, days: number][] = [
  ['Rappeler le garage', 0],
  ['Offrir un vélo à Léa', 0],
  ['Réserver le train de février', 0],
  ['Relire le devis', 1],
  ['Tester la recette du dimanche', 1],
  ['Choisir la couleur du salon', 2],
  ['Demander le numéro du plombier à Noa', 3],
  ['Trouver un cadeau pour les 40 ans de Sam', 5],
  ['Trier les photos de l’été', 9],
  ['Changer l’ampoule du couloir', 12],
  ['Lire le livre prêté par Inès', 20],
]

const DONE = [
  'Payer la cantine',
  'Acheter du pain',
  'Appeler mamie',
  'Rendre les livres',
  'Prendre rendez-vous chez le dentiste',
  'Arroser les plantes',
  'Envoyer le dossier',
  'Sortir le vélo',
  'Écrire à Noa',
  'Réparer la lampe',
  'Imprimer les billets',
  'Préparer la valise',
  'Descendre au marché',
  'Ranger le garage',
  'Répondre à Zoé',
  'Laver la voiture',
  'Commander les lunettes',
]

/** How many were ticked off each day back from today, over and over. */
const RHYTHM = [2, 3, 1, 4, 2, 0, 3, 1, 2, 1, 0]
const MONTHS_IN_DAYS = 180

export function demoNotes(now: Date) {
  const ago = (ms: number) => new Date(now.getTime() - ms)
  const open = OPEN.map(([text, days], i) => ({
    text,
    createdAt: ago(days * DAY + i * HOUR),
    doneAt: null,
  }))
  const days = Array.from(
    { length: MONTHS_IN_DAYS },
    (_, day) => RHYTHM[day % RHYTHM.length],
  )
  const done = days
    .flatMap((count, day) => Array.from({ length: count }, (_, i) => [day, i]))
    .map(([day, i], place) => ({
      text: DONE[place % DONE.length],
      createdAt: ago((day + 1 + (place % 3)) * DAY),
      doneAt: ago(day * DAY + i * HOUR),
    }))
  return [...open, ...done]
}

/** What the demo account shows of the notes. It goes away with them. */
@Injectable()
export class NoteDemo implements OnModuleInit {
  constructor(
    private readonly demo: DemoService,
    private readonly database: DatabaseService,
  ) {}

  onModuleInit(): void {
    this.demo.fillWith(async () => {
      await this.database.db.insert(notesTable).values(demoNotes(new Date()))
    })
  }
}
