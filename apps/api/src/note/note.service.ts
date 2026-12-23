import { Injectable, NotFoundException } from '@nestjs/common'
import { desc, eq } from 'drizzle-orm'
import { DatabaseService } from '#/database/database.service'
import type { NoteDto, WriteNoteDto } from './note.dto'
import { notesTable } from './note.schema'

const noteColumns = {
  id: notesTable.id,
  text: notesTable.text,
  createdAt: notesTable.createdAt,
  updatedAt: notesTable.updatedAt,
}

/**
 * No query names the user: PostgreSQL only shows the rows of the request's
 * user, so the note of someone else is simply not found.
 */
@Injectable()
export class NoteService {
  constructor(private readonly database: DatabaseService) {}

  list(): Promise<NoteDto[]> {
    return this.database.db
      .select(noteColumns)
      .from(notesTable)
      .orderBy(desc(notesTable.createdAt))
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

  async update(id: string, { text }: WriteNoteDto): Promise<NoteDto> {
    const [note] = await this.database.db
      .update(notesTable)
      .set({ text })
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
