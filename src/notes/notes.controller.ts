import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UploadedFile, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { NotesService, CreateNoteDto, UpdateNoteDto } from './notes.service'
import { NoteType } from '@prisma/client'
import { FilesService } from '../common/files/files.service'
import { Express } from 'express'

@Controller('projects/:projectId/notes')
export class NotesController {
  constructor(
    private readonly notesService: NotesService,
    private readonly filesService: FilesService,
  ) {}

  /**
   * Get all notes for a project.
   * GET /projects/:projectId/notes?type=ISSUE
   */
  @Get()
  async list(
    @Param('projectId') projectId: string,
    @Query('type') type?: string,
  ) {
    const noteType = type ? (type.toUpperCase() as NoteType) : undefined
    return this.notesService.listByProject(Number(projectId), noteType)
  }

  /**
   * Create a new note for a project.
   * POST /projects/:projectId/notes
   */
  @Post()
  async create(
    @Param('projectId') projectId: string,
    @Body() dto: CreateNoteDto,
  ) {
    // TODO: Get authorId from JWT when auth is re-enabled
    return this.notesService.create(Number(projectId), dto)
  }

  @Post('image')
  @UseInterceptors(FileInterceptor('image'))
  async uploadImage(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const ownerId = req.user?.sub ? Number(req.user.sub) : 1
    const created = await this.filesService.create({ ownerId, file, type: 'project_note_image' })
    const imageUrl = await this.filesService.getPublicUrl(created.path)
    return { imageUrl }
  }

  /**
   * Update a note. Only author can update.
   * PATCH /projects/:projectId/notes/:noteId
   */
  @Patch(':noteId')
  async update(
    @Param('noteId') noteId: string,
    @Body() dto: UpdateNoteDto,
  ) {
    // TODO: Get userId from JWT when auth is re-enabled
    return this.notesService.update(Number(noteId), dto)
  }

  /**
   * Soft delete a note. Only author can delete.
   * DELETE /projects/:projectId/notes/:noteId
   */
  @Delete(':noteId')
  async delete(@Param('noteId') noteId: string) {
    // TODO: Get userId from JWT when auth is re-enabled
    return this.notesService.delete(Number(noteId))
  }
}

/**
 * Separate controller for note configuration endpoints.
 */
@Controller('note-config')
export class NoteConfigController {
  constructor(private readonly notesService: NotesService) {}

  /**
   * Get all note categories with their types.
   * GET /note-config/categories
   */
  @Get('categories')
  async getCategories() {
    return this.notesService.getCategories()
  }

  /**
   * Get all note types (flat list).
   * GET /note-config/types
   */
  @Get('types')
  async getNoteTypes() {
    return this.notesService.getNoteTypes()
  }
}
