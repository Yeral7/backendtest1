import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { AuthUser } from '../projects.service'

@Injectable()
export class ReportsService {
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

  async list(user: AuthUser, projectId: number, opts: { buildingId?: number; elevationId?: number } = {}) {
    let where: any = {
      projectId,
      buildingId: opts.buildingId ?? undefined,
      elevationId: opts.elevationId ?? undefined,
    }
    try {
      await this.assertProjectManage(user, projectId)
    } catch {
      where.submittedBy = user.id
      if (opts.buildingId) {
        const assigned = await this.prisma.buildingAssignment.findFirst({
          where: { buildingId: opts.buildingId, subcontractorId: user.id },
        })
        if (!assigned) throw new ForbiddenException()
      }
    }
    return this.prisma.elevationProgress.findMany({
      where,
      orderBy: { id: 'desc' },
      take: 50,
      include: { items: true },
    })
  }

  async reviewQueue(
    user: AuthUser,
    projectId: number,
    opts: { buildingId?: number; elevationId?: number; status?: string },
  ) {
    await this.assertProjectManage(user, projectId)
    const where: any = {
      projectId,
      buildingId: opts.buildingId ?? undefined,
      elevationId: opts.elevationId ?? undefined,
      status: opts.status ?? 'pending',
    }
    return this.prisma.elevationProgress.findMany({
      where,
      orderBy: { id: 'desc' },
      include: { items: true },
    })
  }

  async approve(user: AuthUser, reportId: number, reviewNotes: string | null) {
    const report = await this.prisma.elevationProgress.findUnique({ where: { id: reportId } })
    if (!report) throw new NotFoundException('Report not found')
    await this.assertProjectManage(user, report.projectId)
    return this.prisma.elevationProgress.update({
      where: { id: reportId },
      data: {
        status: 'approved',
        reviewedBy: user.id,
        reviewedAt: new Date(),
        reviewNotes,
      },
    })
  }

  async requestChanges(user: AuthUser, reportId: number, reviewNotes: string) {
    const report = await this.prisma.elevationProgress.findUnique({ where: { id: reportId } })
    if (!report) throw new NotFoundException('Report not found')
    await this.assertProjectManage(user, report.projectId)
    return this.prisma.elevationProgress.update({
      where: { id: reportId },
      data: {
        status: 'revision_requested',
        reviewedBy: user.id,
        reviewedAt: new Date(),
        reviewNotes,
      },
    })
  }
}
