import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { AuthUser } from '../projects.service'

@Injectable()
export class BuildingsService {
  constructor(private readonly prisma: PrismaService) {}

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

  async create(user: AuthUser, projectId: number, data: { name: string }) {
    await this.assertProjectManage(user, projectId)
    return this.prisma.building.create({ data: { name: data.name, projectId } })
  }

  async update(user: AuthUser, buildingId: number, data: { name?: string }) {
    const building = await this.prisma.building.findUnique({ where: { id: buildingId } })
    if (!building) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, building.projectId)
    return this.prisma.building.update({
      where: { id: buildingId },
      data: { name: data.name ?? undefined },
    })
  }

  async delete(user: AuthUser, buildingId: number) {
    const building = await this.prisma.building.findUnique({ where: { id: buildingId } })
    if (!building) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, building.projectId)
    return this.prisma.building.delete({ where: { id: buildingId } })
  }
}
