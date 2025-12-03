import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { FilesService } from '../../common/files/files.service'
import { AuthUser } from '../projects.service'
import { Express } from 'express'

@Injectable()
export class ElevationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
  ) {}

  private isAdmin(user: AuthUser) {
    return user.roles?.includes('admin')
  }

  private async assertProjectManage(user: AuthUser, projectId: number) {
    if (this.isAdmin(user)) return
    const project = await this.prisma.project.findFirst({ where: { id: projectId, deletedAt: null } })
    if (!project) throw new NotFoundException('Project not found')
    if (project.userId === user.id) return
    const member = await this.prisma.projectUser.findFirst({ where: { projectId, userId: user.id } })
    if (!member) throw new ForbiddenException()
  }

  async create(user: AuthUser, buildingId: number, data: { name: string; code?: string | null }) {
    const building = await this.prisma.building.findUnique({ where: { id: buildingId } })
    if (!building) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, building.projectId)
    return this.prisma.elevation.create({
      data: { name: data.name, code: data.code ?? null, buildingId },
    })
  }

  async update(user: AuthUser, elevationId: number, data: { name?: string; code?: string | null }) {
    const elevation = await this.prisma.elevation.findUnique({ where: { id: elevationId } })
    if (!elevation) throw new NotFoundException('Elevation not found')
    const building = await this.prisma.building.findUnique({ where: { id: elevation.buildingId } })
    if (!building) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, building.projectId)
    return this.prisma.elevation.update({
      where: { id: elevationId },
      data: { name: data.name ?? undefined, code: data.code ?? undefined },
    })
  }

  async delete(user: AuthUser, elevationId: number) {
    const elevation = await this.prisma.elevation.findUnique({ where: { id: elevationId } })
    if (!elevation) throw new NotFoundException('Elevation not found')
    const building = await this.prisma.building.findUnique({ where: { id: elevation.buildingId } })
    if (!building) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, building.projectId)
    return this.prisma.elevation.delete({ where: { id: elevationId } })
  }

  async setThumbnail(user: AuthUser, elevationId: number, file: Express.Multer.File) {
    const elevation = await this.prisma.elevation.findUnique({ where: { id: elevationId } })
    if (!elevation) throw new NotFoundException('Elevation not found')
    const building = await this.prisma.building.findUnique({ where: { id: elevation.buildingId } })
    if (!building) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, building.projectId)

    const existing = await this.prisma.file.findFirst({
      where: { deletedAt: null, type: 'elevation_thumbnail', fileableId: BigInt(elevationId) },
    })
    if (existing) {
      await this.files.removeThumbnailPairById(existing.id, { sub: user.id, role: user.roles?.[0] })
    }

    const { thumbnail, thumbnailUrl } = await this.files.createWithThumbnail({
      ownerId: user.id,
      file,
      type: 'elevation_thumbnail',
      fileableId: BigInt(elevationId),
    })
    return { elevation, thumbnailUrl }
  }

  async removeThumbnail(user: AuthUser, elevationId: number) {
    const elevation = await this.prisma.elevation.findUnique({ where: { id: elevationId } })
    if (!elevation) throw new NotFoundException('Elevation not found')
    const building = await this.prisma.building.findUnique({ where: { id: elevation.buildingId } })
    if (!building) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, building.projectId)

    const existing = await this.prisma.file.findFirst({
      where: { deletedAt: null, type: 'elevation_thumbnail', fileableId: BigInt(elevationId) },
    })
    if (existing) {
      await this.files.removeThumbnailPairById(existing.id, { sub: user.id, role: user.roles?.[0] })
    }
    return { success: true }
  }
}
