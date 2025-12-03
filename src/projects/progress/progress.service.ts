import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { AuthUser } from '../projects.service'

@Injectable()
export class ProgressService {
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

  private async assertReportAccess(user: AuthUser, projectId: number, buildingId: number) {
    try {
      await this.assertProjectManage(user, projectId)
      return
    } catch {
      const b = await this.prisma.building.findUnique({ where: { id: buildingId } })
      if (!b || b.projectId !== projectId) throw new NotFoundException('Building not in project')
      const assigned = await this.prisma.buildingAssignment.findFirst({
        where: { buildingId, subcontractorId: user.id },
      })
      if (!assigned) throw new ForbiddenException()
    }
  }

  async create(
    user: AuthUser,
    projectId: number,
    data: {
      buildingId: number
      elevationId: number
      applicationId?: number | null
      productId?: number | null
      quantity: string
      unit: 'SQ' | 'LF' | 'EACH'
      notes?: string | null
    },
  ) {
    await this.assertReportAccess(user, projectId, data.buildingId)
    if (!data.applicationId && !data.productId) throw new ForbiddenException('Choose application or product')
    if (data.applicationId && data.productId) throw new ForbiddenException('Choose only one mode')

    const building = await this.prisma.building.findUnique({ where: { id: data.buildingId } })
    if (!building || building.projectId !== projectId) throw new NotFoundException('Building not in project')
    const elevation = await this.prisma.elevation.findUnique({ where: { id: data.elevationId } })
    if (!elevation || elevation.buildingId !== building.id) throw new NotFoundException('Elevation not in building')

    if (data.applicationId) {
      const app = await this.prisma.application.findUnique({ where: { id: data.applicationId } })
      if (!app) throw new NotFoundException('Application not found')
      const inScope = await this.prisma.projectApplication.findUnique({
        where: { projectId_applicationId: { projectId, applicationId: data.applicationId } },
      })
      if (!inScope) throw new ForbiddenException('Application not in project scope')
    }
    if (data.productId) {
      const prod = await this.prisma.product.findUnique({ where: { id: data.productId } })
      if (!prod) throw new NotFoundException('Product not found')
      const inScope = await this.prisma.projectProduct.findUnique({
        where: { projectId_productId: { projectId, productId: data.productId } },
      })
      if (!inScope) throw new ForbiddenException('Product not in project scope')
    }

    return this.prisma.$transaction(async (tx) => {
      const progress = await tx.elevationProgress.create({
        data: {
          projectId,
          buildingId: data.buildingId,
          elevationId: data.elevationId,
          submittedBy: user.id,
          notes: data.notes ?? null,
        },
      })
      await tx.elevationProgressItem.create({
        data: {
          progressId: progress.id,
          applicationId: data.applicationId ?? null,
          productId: data.productId ?? null,
          quantity: data.quantity as any,
          unit: data.unit,
        } as any,
      })
      return progress
    })
  }

  async list(user: AuthUser, projectId: number, opts: { buildingId?: number; elevationId?: number } = {}) {
    await this.assertProjectManage(user, projectId)
    return this.prisma.elevationProgress.findMany({
      where: {
        projectId,
        buildingId: opts.buildingId ?? undefined,
        elevationId: opts.elevationId ?? undefined,
      },
      orderBy: { id: 'desc' },
      take: 50,
      include: { items: true },
    })
  }

  async delete(user: AuthUser, progressId: number) {
    const progress = await this.prisma.elevationProgress.findUnique({ where: { id: progressId } })
    if (!progress) throw new NotFoundException('Progress not found')
    await this.assertProjectManage(user, progress.projectId)
    await this.prisma.elevationProgressItem.deleteMany({ where: { progressId } })
    await this.prisma.elevationProgress.delete({ where: { id: progressId } })
    return { success: true }
  }
}
