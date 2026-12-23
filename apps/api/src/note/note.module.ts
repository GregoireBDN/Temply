import { Module } from '@nestjs/common'
import { AuthModule } from '#/auth'
import { NoteController } from './note.controller'
import { NoteService } from './note.service'

@Module({
  imports: [AuthModule],
  controllers: [NoteController],
  providers: [NoteService],
})
export class NoteModule {}
