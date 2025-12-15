import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { NoteType } from '@prisma/client'

export interface CreateNoteDto {
  content: string
  type?: NoteType
  imageUrls?: string[]
}

export interface UpdateNoteDto {
  content?: string
  type?: NoteType
}

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get all notes for a project, optionally filtered by type.
   * Excludes soft-deleted notes. Returns notes with author info.
   */
  async listByProject(projectId: number, type?: NoteType) {
    const where: any = { projectId, deletedAt: null }
    if (type) {
      where.type = type
    }

    const notes = await this.prisma.projectNote.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        author: {
          select: { id: true, username: true, email: true },
        },
      },
    })

    return notes.map((note) => ({
      id: note.id,
      content: note.content,
      type: note.type,
      imageUrls: note.imageUrls,
      author: {
        id: note.author.id,
        name: note.author.username,
        email: note.author.email,
        initials: this.getInitials(note.author.username),
      },
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
      isEdited: note.updatedAt && note.updatedAt > note.createdAt,
    }))
  }

  /**
   * Create a new note for a project.
   * Temporarily uses authorId=1 since auth is disabled.
   */
  async create(projectId: number, dto: CreateNoteDto, authorId: number = 1) {
    // Verify project exists
    const project = await this.prisma.project.findFirst({
      where: { id: projectId },
    })
    if (!project) throw new NotFoundException('Project not found')

    const note = await this.prisma.projectNote.create({
      data: {
        projectId,
        authorId,
        content: dto.content,
        type: dto.type ?? 'GENERAL',
        imageUrls: dto.imageUrls ?? [],
      },
      include: {
        author: {
          select: { id: true, username: true, email: true },
        },
      },
    })

    return {
      id: note.id,
      content: note.content,
      type: note.type,
      imageUrls: note.imageUrls,
      author: {
        id: note.author.id,
        name: note.author.username,
        email: note.author.email,
        initials: this.getInitials(note.author.username),
      },
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
      isEdited: false,
    }
  }

  /**
   * Update a note. Only the author can update their own notes.
   */
  async update(noteId: number, dto: UpdateNoteDto, userId: number = 1) {
    const note = await this.prisma.projectNote.findFirst({
      where: { id: noteId, deletedAt: null },
    })
    if (!note) throw new NotFoundException('Note not found')

    // Only author can edit their own notes
    if (note.authorId !== userId) {
      throw new ForbiddenException('You can only edit your own notes')
    }

    const updated = await this.prisma.projectNote.update({
      where: { id: noteId },
      data: {
        content: dto.content ?? note.content,
        type: dto.type ?? note.type,
      },
      include: {
        author: {
          select: { id: true, username: true, email: true },
        },
      },
    })

    return {
      id: updated.id,
      content: updated.content,
      type: updated.type,
      imageUrls: updated.imageUrls,
      author: {
        id: updated.author.id,
        name: updated.author.username,
        email: updated.author.email,
        initials: this.getInitials(updated.author.username),
      },
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      isEdited: true,
    }
  }

  /**
   * Soft delete a note. Only the author can delete their own notes.
   */
  async delete(noteId: number, userId: number = 1) {
    const note = await this.prisma.projectNote.findFirst({
      where: { id: noteId, deletedAt: null },
    })
    if (!note) throw new NotFoundException('Note not found')

    // Only author can delete their own notes
    if (note.authorId !== userId) {
      throw new ForbiddenException('You can only delete your own notes')
    }

    await this.prisma.projectNote.update({
      where: { id: noteId },
      data: { deletedAt: new Date() },
    })
    return { success: true }
  }

  /**
   * Get all note categories with their types.
   */
  async getCategories() {
    return this.prisma.noteCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        noteTypes: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    })
  }

  /**
   * Get all note types (flat list).
   */
  async getNoteTypes() {
    return this.prisma.noteTypeConfig.findMany({
      orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
      include: {
        category: true,
      },
    })
  }

  /**
   * Helper to generate initials from a name.
   */
  private getInitials(name: string): string {
    if (!name) return '??'
    const parts = name.trim().split(/\s+/)
    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase()
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
}
