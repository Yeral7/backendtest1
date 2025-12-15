import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { FilesService } from '../common/files/files.service'
import { Express } from 'express'
import { EquipmentServiceStatus, LifecycleStage, ProjectType } from '@prisma/client'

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
    const where: any = {}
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

  /**
   * Get full project details for the drawer view.
   * Includes builder, coordinator, field manager, dates, and project metadata.
   */
  async getDetails(projectId: number) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId },
      include: {
        builder: true,
        coordinator: {
          select: { id: true, username: true, email: true },
        },
        fieldManager: {
          select: { id: true, username: true, email: true },
        },
      },
    })

    if (!project) throw new NotFoundException('Project not found')

    return {
      id: project.id,
      name: project.name,
      description: project.description,
      address: project.exactLocation,
      lifecycleStage: project.lifecycleStage,
      projectType: project.projectType,
      percentComplete: Number(project.percentComplete),
      startDate: project.startDate,
      estCompletionDate: project.estCompletionDate,
      crewSize: project.crewSize,
      squares: project.squares,
      contractValue: project.contractValue ? Number(project.contractValue) : null,
      builder: project.builder
        ? { id: project.builder.id, name: project.builder.name }
        : null,
      coordinator: project.coordinator
        ? { id: project.coordinator.id, name: project.coordinator.username, email: project.coordinator.email }
        : null,
      fieldManager: project.fieldManager
        ? { id: project.fieldManager.id, name: project.fieldManager.username, email: project.fieldManager.email }
        : null,
    }
  }

  async listProjectEquipment(projectId: number) {
    const project = await this.prisma.project.findFirst({ where: { id: projectId } })
    if (!project) throw new NotFoundException('Project not found')

    const today = new Date()

    const rows = await this.prisma.equipmentAssignment.findMany({
      where: {
        projectId,
        OR: [{ endDate: null }, { endDate: { gte: today } }],
      },
      include: {
        equipment: {
          select: {
            id: true,
            name: true,
            serialCode: true,
            type: true,
            status: true,
            services: {
              where: {
                status: {
                  in: [EquipmentServiceStatus.SCHEDULED, EquipmentServiceStatus.IN_PROGRESS],
                },
                scheduledEnd: { gte: today },
              },
              orderBy: { scheduledStart: 'asc' },
            },
          },
        },
      },
      orderBy: { startDate: 'asc' },
    })

    return rows.map((a) => {
      const services = a.equipment.services
      const active = services.find(
        (s) => s.scheduledStart.getTime() <= today.getTime() && s.scheduledEnd.getTime() >= today.getTime(),
      )
      const next = active || services.find((s) => s.scheduledStart.getTime() > today.getTime())

      return {
        assignmentId: a.id,
        equipmentId: a.equipment.id,
        equipmentName: a.equipment.name,
        serialCode: a.equipment.serialCode,
        type: a.equipment.type,
        status: a.equipment.status,
        deliveryDate: a.startDate,
        pickupDate: a.endDate,
        nextService: next
          ? {
              id: next.id,
              type: next.type,
              status: next.status,
              scheduledStart: next.scheduledStart,
              scheduledEnd: next.scheduledEnd,
            }
          : null,
      }
    })
  }

  /**
   * Dashboard-optimized project list for gallery cards.
   * Returns only fields needed for cards: name, location, type, stage, builder, coordinator, field manager.
   * Supports filtering by lifecycleStage.
   */
  async listDashboard(lifecycleStage?: string) {
    const where: any = {}
    
    // Filter by lifecycle stage if provided
    if (lifecycleStage && lifecycleStage !== 'all') {
      const stage = lifecycleStage.toUpperCase()
      // Mission Control / Equipment should not show estimation/proposal projects.
      if (stage === 'ESTIMATION' || stage === 'PROPOSAL') {
        return []
      }
      where.lifecycleStage = stage
    } else {
      where.lifecycleStage = { not: 'ESTIMATION' }
    }

    const projects = await this.prisma.project.findMany({
      where,
      orderBy: { id: 'desc' },
      select: {
        id: true,
        name: true,
        exactLocation: true,
        lifecycleStage: true,
        projectType: true,
        percentComplete: true,
        builder: {
          select: {
            id: true,
            name: true,
          },
        },
        coordinator: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
        fieldManager: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
      },
    })

    return projects.map((p) => ({
      id: p.id,
      name: p.name,
      address: p.exactLocation,
      lifecycleStage: p.lifecycleStage,
      projectType: p.projectType,
      percentComplete: Number(p.percentComplete),
      builder: p.builder ? { id: p.builder.id, name: p.builder.name } : null,
      coordinator: p.coordinator
        ? { id: p.coordinator.id, name: p.coordinator.username }
        : null,
      fieldManager: p.fieldManager
        ? { id: p.fieldManager.id, name: p.fieldManager.username }
        : null,
    }))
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
    const project = await this.prisma.project.findFirst({ where: { id } })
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
   * Create a project for coordinators (no ESTIMATION stage).
   * Only coordinators and admins can create.
   */
  async createCoordination(user: AuthUser, data: {
    name: string
    exactLocation: string
    lifecycleStage?: string
    projectType?: string
    startDate?: string
    endDate?: string
    clientName?: string
    notes?: string
  }) {
    if (!user.roles.includes('coordinator') && !user.roles.includes('admin')) {
      throw new ForbiddenException('Only coordinators and admins can create projects')
    }

    if (data.lifecycleStage === 'ESTIMATION') {
      throw new ForbiddenException('ESTIMATION stage not allowed for coordinator project creation')
    }

    const project = await this.prisma.project.create({
      data: {
        name: data.name,
        exactLocation: data.exactLocation,
        lifecycleStage: (data.lifecycleStage as LifecycleStage) || LifecycleStage.AWARDED,
        projectType: (data.projectType as ProjectType) || null,
        startDate: data.startDate ? new Date(data.startDate) : null,
        estCompletionDate: data.endDate ? new Date(data.endDate) : null,
        description: data.notes || null,
        userId: user.id,
      },
    })

    return project
  }

  /**
   * Soft delete a project by setting deletedAt timestamp.
   * Only owner or admin can delete.
   */
  async softDelete(user: AuthUser, id: number) {
    await this.get(user, id)
    return this.prisma.project.update({ where: { id }, data: { } })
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
    const project = await this.prisma.project.findFirst({ where: { id: projectId } })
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

  // ------------------------
  // Buildings - MOVED to BuildingsService
  // ------------------------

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
  // Elevations - MOVED to ElevationsService
  // ------------------------

  // ------------------------
  // Assignments - MOVED to AssignmentsService
  // ------------------------

  // ------------------------
  // Progress - MOVED to ProgressService
  // ------------------------

  // ------------------------
  // Reports - MOVED to ReportsService
  // ------------------------

  // ------------------------
  // Thumbnails
  // ------------------------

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

  // Elevation thumbnails - MOVED to ElevationsService
}

