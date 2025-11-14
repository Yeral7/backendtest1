import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { FilesService } from '../../common/files/files.service'
import type { AuthUser } from '../projects.service'

/**
 * Service: WeeklyReviews
 *
 * Encapsulates weekly review operations for elevations.
 * Logic was moved from ProjectsService to keep the main service focused on
 * project-level concerns.
 */
@Injectable()
export class WeeklyReviewsService {
  constructor(private readonly prisma: PrismaService, private readonly files: FilesService) {}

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

  private async elevationImageUrls(elevationId: number) {
    const f = await this.prisma.file.findFirst({
      where: { deletedAt: null, type: 'elevation_thumbnail', fileableId: BigInt(elevationId) },
      orderBy: { id: 'desc' },
    })
    if (!f) return { image: null, thumbnail: null }
    const thumbUrl = await this.files.getPublicUrl(f.path)
    const originalPath = f.path.replace('/thumbnails/', '/original/')
    const origUrl = await this.files.getPublicUrl(originalPath)
    return { image: origUrl, thumbnail: thumbUrl }
  }

  /** Read weekly reviews for a given project and weekStart date (YYYY-MM-DD). FM only via controller roles. */
  async getWeeklyReviews(user: AuthUser, projectId: number, weekStartISO: string) {
    await this.assertProjectManage(user, projectId)
    const weekStart = new Date(weekStartISO)
    const buildings = await this.prisma.building.findMany({
      where: { projectId },
      orderBy: { id: 'asc' },
      include: { elevations: { orderBy: { id: 'asc' } } },
    })
    const elevationIds = buildings.flatMap((b) => b.elevations.map((e) => e.id))
    const forWeek = new Map<number, number>()
    const latest = new Map<number, number>()
    if (elevationIds.length > 0) {
      const cur = await this.prisma.elevationProgressReview.findMany({
        where: { elevationId: { in: elevationIds }, weekStart },
      })
      for (const r of cur as any[]) {
        const eid = r.elevationId as number
        const pct = Number(r.percentComplete as any)
        if (!isNaN(pct)) forWeek.set(eid, pct)
      }
      const all = await this.prisma.elevationProgressReview.findMany({
        where: { elevationId: { in: elevationIds } },
        orderBy: [{ elevationId: 'asc' }, { weekStart: 'desc' }],
      })
      for (const r of all as any[]) {
        const eid = r.elevationId as number
        if (!latest.has(eid)) {
          const pct = Number(r.percentComplete as any)
          if (!isNaN(pct)) latest.set(eid, pct)
        }
      }
    }
    return Promise.all(
      buildings.map(async (b) => ({
        ...b,
        elevations: await Promise.all(
          b.elevations.map(async (e) => ({
            ...e,
            percentCompleteForWeek: forWeek.has(e.id) ? Number(forWeek.get(e.id)) : null,
            latestPercentComplete: Number(latest.get(e.id) ?? 0),
            ...(await this.elevationImageUrls(e.id)),
          })),
        ),
      })),
    )
  }

  /** Upsert a weekly review for an elevation (FM only via controller roles). */
  async upsertWeeklyReview(
    user: AuthUser,
    projectId: number,
    elevationId: number,
    weekStartISO: string,
    percentComplete: number,
    notes?: string | null,
  ) {
    const elevation = await this.prisma.elevation.findUnique({ where: { id: elevationId } })
    if (!elevation) throw new NotFoundException('Elevation not found')
    const building = await this.prisma.building.findUnique({ where: { id: elevation.buildingId } })
    if (!building || building.projectId !== projectId) throw new NotFoundException('Elevation not in project')
    await this.assertProjectManage(user, projectId)
    const weekStart = new Date(weekStartISO)
    await this.prisma.elevationProgressReview.upsert({
      where: { elevationId_weekStart: { elevationId, weekStart } },
      update: { percentComplete: percentComplete as any, notes: notes ?? undefined, decidedBy: user.id },
      create: {
        elevationId,
        weekStart,
        percentComplete: percentComplete as any,
        decidedBy: user.id,
        notes: notes ?? undefined,
      },
    })
    return { success: true }
  }
}
