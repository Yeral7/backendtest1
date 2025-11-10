import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { FilesService } from '../common/files/files.service'
import { Express } from 'express'

/** Minimal user info extracted from JWT for authorization checks. */
export interface AuthUser {
  id: number
  roles: string[]
}

/**
 * Service: Projects
 *
 * Handles CRUD operations and membership management for projects.
 * Enforces role-based access: admins see all, field managers see their own.
 */
@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService, private readonly files: FilesService) {}

  /** Check if user has 'admin' role. */
  private isAdmin(user: AuthUser) {
    return user.roles?.includes('admin')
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

  /** Check if user has 'field manager' role. */
  private isFieldManager(user: AuthUser) {
    return user.roles?.includes('field manager')
  }

  private async projectImageUrls(projectId: number) {
    const f = await this.prisma.file.findFirst({
      where: { deletedAt: null, type: 'project_thumbnail', fileableId: BigInt(projectId) },
      orderBy: { id: 'desc' },
    })
    if (!f) return { image: null, thumbnail: null }
    const thumbUrl = await this.files.getPublicUrl(f.path)
    const originalPath = f.path.replace('/thumbnails/', '/original/')
    const origUrl = await this.files.getPublicUrl(originalPath)
    return { image: origUrl, thumbnail: thumbUrl }
  }

  private async computeProjectPercent(projectId: number) {
    const elevations = await this.prisma.elevation.findMany({
      where: { building: { projectId } },
      select: { id: true },
      orderBy: { id: 'asc' },
    })
    if (elevations.length === 0) return 0
    const elevationIds = elevations.map((e) => e.id)
    const reviews = await this.prisma.elevationProgressReview.findMany({
      where: { elevationId: { in: elevationIds } },
      orderBy: [{ elevationId: 'asc' }, { weekStart: 'desc' }],
    })
    const latest = new Map<number, number>()
    for (const r of reviews as any[]) {
      const eid = r.elevationId as number
      if (!latest.has(eid)) {
        const pct = Number(r.percentComplete as any)
        if (!isNaN(pct)) latest.set(eid, pct)
      }
    }
    const values = elevations.map((e) => Number(latest.get(e.id) ?? 0))
    if (values.length === 0) return 0
    const avg = values.reduce((a, b) => a + b, 0) / values.length
    return Math.round(avg * 100) / 100
  }

  /**
   * Create a new project owned by the authenticated user.
   * @param user - Authenticated user context
   * @param data - Project name and optional description
   * @returns The created project
   */
  async create(user: AuthUser, data: { name: string; description?: string | null }) {
    return this.prisma.project.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        userId: user.id,
      },
    })
  }

  /**
   * List projects visible to the current user.
   * Admins: see all non-deleted projects.
   * Field managers: see only their own.
   * Others: empty list.
   */
  async list(user: AuthUser) {
    const where: any = { deletedAt: null }
    if (!this.isAdmin(user)) {
      if (!this.isFieldManager(user)) return []
      where.userId = user.id
    }
    const rows = await this.prisma.project.findMany({ where, orderBy: { id: 'desc' } })
    return Promise.all(
      rows.map(async (p) => {
        const urls = await this.projectImageUrls(p.id)
        const percentComplete = await this.computeProjectPercent(p.id)
        const buildingsCount = await this.prisma.building.count({ where: { projectId: p.id } })
        return { ...p, percentComplete, buildingsCount, ...urls }
      }),
    )
  }

  // ------------------------
  // Weekly Reviews (ElevationProgressReview)
  // ------------------------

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

  /**
   * Fetch a single project by ID.
   * Throws NotFoundException if not found or soft-deleted.
   * Throws ForbiddenException if user is not admin and not the owner.
   */
  async get(user: AuthUser, id: number) {
    const project = await this.prisma.project.findFirst({ where: { id, deletedAt: null } })
    if (!project) throw new NotFoundException('Project not found')
    if (!this.isAdmin(user) && project.userId !== user.id) throw new ForbiddenException()
    const urls = await this.projectImageUrls(project.id)
    const percentComplete = await this.computeProjectPercent(project.id)
    return { ...project, percentComplete, ...urls }
  }

  /**
   * Update a project's name and/or description.
   * Only owner or admin can update.
   * Reuses `get()` to enforce ownership.
   */
  async update(user: AuthUser, id: number, data: { name?: string; description?: string | null }) {
    const project = await this.get(user, id)
    return this.prisma.project.update({
      where: { id },
      data: {
        name: data.name ?? project.name,
        description: data.description ?? project.description,
      },
    })
  }

  /**
   * Soft delete a project by setting deletedAt timestamp.
   * Only owner or admin can delete.
   */
  async softDelete(user: AuthUser, id: number) {
    await this.get(user, id)
    return this.prisma.project.update({ where: { id }, data: { deletedAt: new Date() } })
  }

  /**
   * Assign multiple users to a project (idempotent).
   * Deduplicates user IDs and skips existing assignments.
   * @returns Prisma createMany result with count of inserted rows
   */
  async assignUsers(user: AuthUser, projectId: number, users: number[]) {
    await this.get(user, projectId)
    const uniqueIds = Array.from(new Set(users.map((u) => Number(u)))).filter((u) => u > 0)
    if (uniqueIds.length === 0) return { count: 0 }
    return this.prisma.projectUser.createMany({
      data: uniqueIds.map((userId) => ({ projectId, userId })),
      skipDuplicates: true,
    })
  }

  /**
   * Unassign multiple users from a project (bulk delete).
   * Removes matching ProjectUser records.
   * @returns Prisma deleteMany result with count of deleted rows
   */
  async unassignUsers(user: AuthUser, projectId: number, users: number[]) {
    await this.get(user, projectId)
    const uniqueIds = Array.from(new Set(users.map((u) => Number(u)))).filter((u) => u > 0)
    if (uniqueIds.length === 0) return { count: 0 }
    return this.prisma.projectUser.deleteMany({
      where: { projectId, userId: { in: uniqueIds } },
    })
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

  /** Internal: allow FM/admin/members OR assigned subcontractor (for reports). */
  private async assertReportAccess(user: AuthUser, projectId: number, buildingId: number) {
    try {
      await this.assertProjectManage(user, projectId)
      return
    } catch {
      // Not a manager/member; allow assigned subcontractor only
      const b = await this.prisma.building.findUnique({ where: { id: buildingId } })
      if (!b || b.projectId !== projectId) throw new NotFoundException('Building not in project')
      const assigned = await this.prisma.buildingAssignment.findFirst({
        where: { buildingId, subcontractorId: user.id },
      })
      if (!assigned) throw new ForbiddenException()
    }
  }

  // ------------------------
  // Buildings
  // ------------------------

  /** Return project site structure (buildings with elevations). */
  async getStructure(user: AuthUser, projectId: number) {
    await this.assertProjectManage(user, projectId)
    const buildings = await this.prisma.building.findMany({
      where: { projectId },
      orderBy: { id: 'asc' },
      include: { elevations: { orderBy: { id: 'asc' } } },
    })
    const elevationIds = buildings.flatMap((b) => b.elevations.map((e) => e.id))
    const latest = new Map<number, number>()
    if (elevationIds.length > 0) {
      const reviews = await this.prisma.elevationProgressReview.findMany({
        where: { elevationId: { in: elevationIds } },
        orderBy: [{ elevationId: 'asc' }, { weekStart: 'desc' }],
      })
      for (const r of reviews as any[]) {
        const eid = r.elevationId as number
        if (!latest.has(eid)) {
          const pct = Number(r.percentComplete as any)
          if (!isNaN(pct)) latest.set(eid, pct)
        }
      }
    }
    return Promise.all(
      buildings.map(async (b) => {
        const elevationPercentsAll = b.elevations.map((e) => Number(latest.get(e.id) ?? 0))
        const buildingPct =
          elevationPercentsAll.length > 0
            ? Math.round((elevationPercentsAll.reduce((a, c) => a + c, 0) / elevationPercentsAll.length) * 100) / 100
            : 0
        return {
          ...b,
          percentComplete: buildingPct,
          elevations: await Promise.all(
            b.elevations.map(async (e) => ({
              ...e,
              percentComplete: latest.get(e.id) ?? 0,
              ...(await this.elevationImageUrls(e.id)),
            })),
          ),
        }
      }),
    )
  }

  /** Create a building under a project. */
  async createBuilding(user: AuthUser, projectId: number, data: { name: string }) {
    await this.assertProjectManage(user, projectId)
    return this.prisma.building.create({ data: { name: data.name, projectId } })
  }

  /** Update a building (name). */
  async updateBuilding(user: AuthUser, buildingId: number, data: { name?: string }) {
    const b = await this.prisma.building.findUnique({ where: { id: buildingId } })
    if (!b) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, b.projectId)
    return this.prisma.building.update({ where: { id: buildingId }, data: { name: data.name ?? undefined } })
  }

  /** Delete a building (cascade via FK). */
  async deleteBuilding(user: AuthUser, buildingId: number) {
    const b = await this.prisma.building.findUnique({ where: { id: buildingId } })
    if (!b) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, b.projectId)
    return this.prisma.building.delete({ where: { id: buildingId } })
  }

  /**
   * Read project scope: applications and products configured for a project.
   * Access: FM/Admin/Members OR subcontractors assigned to any building in the project.
   */
  async getScope(user: AuthUser, projectId: number) {
    // Allow managers/members; otherwise allow assigned subcontractors to any building in project
    try {
      await this.assertProjectManage(user, projectId)
    } catch {
      const assigned = await this.prisma.buildingAssignment.findFirst({
        where: { subcontractorId: user.id, building: { projectId } },
      })
      if (!assigned) throw new ForbiddenException()
    }

    const applications = await this.prisma.projectApplication.findMany({
      where: { projectId },
      orderBy: { applicationId: 'asc' },
      include: {
        application: { select: { id: true, name: true, code: true } },
      },
    })

    const products = await this.prisma.projectProduct.findMany({
      where: { projectId },
      orderBy: { productId: 'asc' },
      include: {
        product: { select: { id: true, name: true, specId: true, variantId: true } },
      },
    })

    return { applications, products }
  }

  // ------------------------
  // Elevations
  // ------------------------

  /** Create an elevation for a building. */
  async createElevation(user: AuthUser, buildingId: number, data: { name: string; code?: string | null }) {
    const b = await this.prisma.building.findUnique({ where: { id: buildingId } })
    if (!b) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, b.projectId)
    return this.prisma.elevation.create({ data: { name: data.name, code: data.code ?? null, buildingId } })
  }

  /** Update an elevation (name/code). */
  async updateElevation(user: AuthUser, elevationId: number, data: { name?: string; code?: string | null }) {
    const e = await this.prisma.elevation.findUnique({ where: { id: elevationId } })
    if (!e) throw new NotFoundException('Elevation not found')
    const b = await this.prisma.building.findUnique({ where: { id: e.buildingId } })
    if (!b) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, b.projectId)
    return this.prisma.elevation.update({
      where: { id: elevationId },
      data: { name: data.name ?? undefined, code: data.code ?? undefined },
    })
  }

  /** Delete an elevation. */
  async deleteElevation(user: AuthUser, elevationId: number) {
    const e = await this.prisma.elevation.findUnique({ where: { id: elevationId } })
    if (!e) throw new NotFoundException('Elevation not found')
    const b = await this.prisma.building.findUnique({ where: { id: e.buildingId } })
    if (!b) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, b.projectId)
    return this.prisma.elevation.delete({ where: { id: elevationId } })
  }

  // ------------------------
  // Assignments (Building ↔ Subcontractor)
  // ------------------------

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

  // ------------------------
  // Progress (daily report skeleton)
  // ------------------------

  /** Create a minimal daily progress entry with one item (application or product). */
  async createProgress(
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
    // Allow FM/admin/members, or assigned subcontractor
    await this.assertReportAccess(user, projectId, data.buildingId)
    if (!data.applicationId && !data.productId) throw new ForbiddenException('Choose application or product')
    if (data.applicationId && data.productId) throw new ForbiddenException('Choose only one mode')

    // Validate structure binding & scope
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
          quantity: data.quantity as any, // Decimal string
          unit: data.unit,
        } as any,
      })
      return progress
    })
  }

  /** List recent progress for a project (optionally by building/elevation). */
  async listProgress(
    user: AuthUser,
    projectId: number,
    opts: { buildingId?: number; elevationId?: number } = {},
  ) {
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

  /** List reports; subs see only their own reports in the project. */
  async listReports(
    user: AuthUser,
    projectId: number,
    opts: { buildingId?: number; elevationId?: number } = {},
  ) {
    // Subs can read their own; FM/admin/members can read project-wide
    let where: any = {
      projectId,
      buildingId: opts.buildingId ?? undefined,
      elevationId: opts.elevationId ?? undefined,
    }
    try {
      await this.assertProjectManage(user, projectId)
    } catch {
      // Not a manager/member → restrict to own submissions
      where.submittedBy = user.id
      // also ensure user is assigned if filtering by building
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

  /** Delete a progress record (admin/FM). */
  async deleteProgress(user: AuthUser, progressId: number) {
    const p = await this.prisma.elevationProgress.findUnique({ where: { id: progressId } })
    if (!p) throw new NotFoundException('Progress not found')
    await this.assertProjectManage(user, p.projectId)
    await this.prisma.elevationProgressItem.deleteMany({ where: { progressId } })
    await this.prisma.elevationProgress.delete({ where: { id: progressId } })
    return { success: true }
  }

  // Approvals (FM/Admin)

  /** Review queue: pending reports for the project (filterable). */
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

  /** Approve a report. */
  async approveReport(user: AuthUser, reportId: number, reviewNotes: string | null) {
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

  /** Request changes on a report. */
  async requestChangesReport(user: AuthUser, reportId: number, reviewNotes: string) {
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

  // Thumbnails

  async setProjectThumbnail(user: AuthUser, projectId: number, file: Express.Multer.File) {
    await this.assertProjectManage(user, projectId)
    const project = await this.prisma.project.findUnique({ where: { id: projectId } })
    if (!project) throw new NotFoundException('Project not found')

    // If an old polymorphic thumbnail exists, remove it first
    const existing = await this.prisma.file.findFirst({
      where: { deletedAt: null, type: 'project_thumbnail', fileableId: BigInt(projectId) },
    })
    if (existing) {
      await this.files.removeThumbnailPairById(existing.id, { sub: user.id, role: user.roles?.[0] })
    }

    const { thumbnail, thumbnailUrl } = await this.files.createWithThumbnail({
      ownerId: user.id,
      file,
      type: 'project_thumbnail',
      fileableId: BigInt(projectId),
    })
    return { project, thumbnailUrl }
  }

  async removeProjectThumbnail(user: AuthUser, projectId: number) {
    await this.assertProjectManage(user, projectId)
    const project = await this.prisma.project.findUnique({ where: { id: projectId } })
    if (!project) throw new NotFoundException('Project not found')
    const existing = await this.prisma.file.findFirst({
      where: { deletedAt: null, type: 'project_thumbnail', fileableId: BigInt(projectId) },
    })
    if (existing) {
      await this.files.removeThumbnailPairById(existing.id, { sub: user.id, role: user.roles?.[0] })
    }
    return { success: true }
  }

  async setElevationThumbnail(user: AuthUser, elevationId: number, file: Express.Multer.File) {
    const elevation = await this.prisma.elevation.findUnique({ where: { id: elevationId } })
    if (!elevation) throw new NotFoundException('Elevation not found')
    const b = await this.prisma.building.findUnique({ where: { id: elevation.buildingId } })
    if (!b) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, b.projectId)

    // Remove existing polymorphic elevation thumbnail if any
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

  async removeElevationThumbnail(user: AuthUser, elevationId: number) {
    const elevation = await this.prisma.elevation.findUnique({ where: { id: elevationId } })
    if (!elevation) throw new NotFoundException('Elevation not found')
    const b = await this.prisma.building.findUnique({ where: { id: elevation.buildingId } })
    if (!b) throw new NotFoundException('Building not found')
    await this.assertProjectManage(user, b.projectId)

    const existing = await this.prisma.file.findFirst({
      where: { deletedAt: null, type: 'elevation_thumbnail', fileableId: BigInt(elevationId) },
    })
    if (existing) {
      await this.files.removeThumbnailPairById(existing.id, { sub: user.id, role: user.roles?.[0] })
    }
    return { success: true }
  }
}

