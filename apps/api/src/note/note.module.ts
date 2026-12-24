import { Module } from '@nestjs/common'
import { AuthModule } from '#/auth'
import { NoteController } from './note.controller'
import { NoteDemo } from './note.demo'
import { NoteService } from './note.service'

@Module({
  imports: [AuthModule],
  controllers: [NoteController],
  providers: [NoteService, NoteDemo],
})
export class NoteModule {}
