import { Injectable, NotFoundException } from '@nestjs/common'
import { eq } from 'drizzle-orm'
import { DatabaseService } from '#/database/database.service'
import { type PublicUser, publicUserColumns, usersTable } from '#/user/user.schema'
import type { UpdateProfileDto } from '#/user/user.dto'

@Injectable()
export class UserService {
  constructor(private readonly db: DatabaseService) {}

  async update(id: string, { name, theme }: UpdateProfileDto): Promise<PublicUser> {
    const [user] = await this.db.db
      .update(usersTable)
      // Named fields only: a new column never becomes writable by accident.
      .set({ name, theme, updatedAt: new Date() })
      .where(eq(usersTable.id, id))
      .returning(publicUserColumns)

    if (!user) throw new NotFoundException('User not found')
    return user
  }

  async remove(id: string): Promise<void> {
    const [user] = await this.db.db
      .delete(usersTable)
      .where(eq(usersTable.id, id))
      .returning({ id: usersTable.id })

    if (!user) throw new NotFoundException('User not found')
  }
}
