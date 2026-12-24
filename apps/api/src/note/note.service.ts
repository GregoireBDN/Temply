import { Injectable, NotFoundException } from '@nestjs/common'
import {
  and,
  asc,
  count,
  desc,
  eq,
  isNotNull,
  isNull,
  sql,
  type SQLWrapper,
} from 'drizzle-orm'
import { DatabaseService } from '#/database/database.service'
import type {
  ChangeNoteDto,
  ListNotesDto,
  NoteDto,
  NotePageDto,
  WriteNoteDto,
} from './note.dto'
import { notesTable } from './note.schema'

const noteColumns = {
  id: notesTable.id,
  text: notesTable.text,
  doneAt: notesTable.doneAt,
  createdAt: notesTable.createdAt,
  updatedAt: notesTable.updatedAt,
}

/** « Réserver » is found by « reserver », and sorted next to it. */
const folded = (text: SQLWrapper | string) =>
  sql`regexp_replace(normalize(lower(${text}), NFD), '[\\u0300-\\u036f]', '', 'g')`

/** The id last: two equal rows never swap between two pages. */
const ORDERS = {
  newest: [desc(notesTable.createdAt), desc(notesTable.id)],
  oldest: [asc(notesTable.createdAt), asc(notesTable.id)],
  text: [asc(folded(notesTable.text)), asc(notesTable.id)],
}

const STATES = {
  open: isNull(notesTable.doneAt),
  done: isNotNull(notesTable.doneAt),
}

/**
 * No query names the user: PostgreSQL only shows the rows of the request's
 * user, so the note of someone else is simply not found.
 */
@Injectable()
export class NoteService {
  constructor(private readonly database: DatabaseService) {}

  async list(query: ListNotesDto): Promise<NotePageDto> {
    const search = query.search?.trim()
    const where = and(
      query.state && STATES[query.state],
      // `strpos`, not `like`: a « % » typed is a « % » searched.
      search
        ? sql`strpos(${folded(notesTable.text)}, ${folded(sql`${search}::text`)}) > 0`
        : undefined,
    )
    const items = await this.database.db
      .select(noteColumns)
      .from(notesTable)
      .where(where)
      .orderBy(...ORDERS[query.sort])
      .limit(query.limit)
      .offset(query.offset)
    const [{ total }] = await this.database.db
      .select({ total: count() })
      .from(notesTable)
      .where(where)
    return { items, total }
  }

  async get(id: string): Promise<NoteDto> {
    const [note] = await this.database.db
      .select(noteColumns)
      .from(notesTable)
      .where(eq(notesTable.id, id))
    return found(note)
  }

  async create({ text }: WriteNoteDto): Promise<NoteDto> {
    const [note] = await this.database.db
      .insert(notesTable)
      .values({ text })
      .returning(noteColumns)
    return note
  }

  async update(id: string, { text, done }: ChangeNoteDto): Promise<NoteDto> {
    const [note] = await this.database.db
      .update(notesTable)
      .set({
        text,
        // Ticked twice, it keeps the first date.
        doneAt:
          done === undefined
            ? undefined
            : done
              ? sql`coalesce(${notesTable.doneAt}, now())`
              : null,
      })
      .where(eq(notesTable.id, id))
      .returning(noteColumns)
    return found(note)
  }

  async remove(id: string): Promise<void> {
    const [note] = await this.database.db
      .delete(notesTable)
      .where(eq(notesTable.id, id))
      .returning(noteColumns)
    found(note)
  }
}

function found(note: NoteDto | undefined): NoteDto {
  if (!note) throw new NotFoundException('Note not found')
  return note
}
