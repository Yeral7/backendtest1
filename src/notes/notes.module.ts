import { Module } from '@nestjs/common'
import { NotesController, NoteConfigController } from './notes.controller'
import { NotesService } from './notes.service'
import { PrismaModule } from '../prisma/prisma.module'
import { FilesModule } from '../common/files/files.module'

@Module({
  imports: [PrismaModule, FilesModule],
  controllers: [NotesController, NoteConfigController],
  providers: [NotesService],
  exports: [NotesService],
})
export class NotesModule {}
