import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import type { AuthUser } from '../projects.service'

/**
 * Service: Assignments
 *
 * Encapsulates building ↔ subcontractor assignments.
 * Logic moved from ProjectsService to keep the main service focused on project-level concerns.
 */
@Injectable()
export class AssignmentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Check if user has 'admin' role. */
  private isAdmin(user: AuthUser) {
    return user.roles?.includes('admin')
  }

  /** Internal: allow admin, project owner, or project member to manage project resources. */
  private async assertProjectManage(user: AuthUser, projectId: number) {
    if (this.isAdmin(user)) return
    const project = await this.prisma.project.findFirst({ where: { id: projectId, deletedAt: null } })
    if (!project) throw new NotFoundException('Project not found')
    if (project.userId === user.id) return
    const member = await this.prisma.projectUser.findFirst({ where: { projectId, userId: user.id } })
    if (!member) throw new ForbiddenException()
  }

  /** List assignments for a project (building ↔ subcontractor). */
  async listAssignments(user: AuthUser, projectId: number) {
    await this.assertProjectManage(user, projectId)
    const rows = await this.prisma.buildingAssignment.findMany({
      where: { building: { projectId } },
      include: {
        building: { select: { id: true, name: true } },
        subcontractor: { select: { id: true, username: true } },
      },
      orderBy: { id: 'asc' },
    })
    return rows.map((r) => ({
      projectId,
      buildingId: r.building.id,
      buildingName: r.building.name,
      subcontractorId: r.subcontractor.id,
      subcontractorName: r.subcontractor.username,
    }))
  }

  /** Assign a subcontractor to a building under a project. */
  async assignSubcontractor(
    user: AuthUser,
    projectId: number,
    buildingId: number,
    subcontractorId: number,
  ) {
    const b = await this.prisma.building.findUnique({ where: { id: buildingId } })
    if (!b || b.projectId !== projectId) throw new NotFoundException('Building not in project')
    await this.assertProjectManage(user, projectId)
    const existing = await this.prisma.buildingAssignment.findFirst({
      where: { buildingId, subcontractorId },
    })
    if (existing) return existing
    return this.prisma.buildingAssignment.create({ data: { buildingId, subcontractorId } })
  }

  /** Unassign a subcontractor from a building under a project. */
  async unassignSubcontractor(
    user: AuthUser,
    projectId: number,
    buildingId: number,
    subcontractorId: number,
  ) {
    const b = await this.prisma.building.findUnique({ where: { id: buildingId } })
    if (!b || b.projectId !== projectId) throw new NotFoundException('Building not in project')
    await this.assertProjectManage(user, projectId)
    await this.prisma.buildingAssignment.deleteMany({ where: { buildingId, subcontractorId } })
    return { success: true }
  }
}
