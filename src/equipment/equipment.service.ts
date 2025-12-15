import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { AuthUser } from '../projects/projects.service'
import { EquipmentServiceStatus, EquipmentServiceType, EquipmentStatus, EquipmentType } from '@prisma/client'

const FAR_FUTURE = new Date('9999-12-31T00:00:00.000Z')

function endOrFuture(end: Date | null | undefined) {
  return end ?? FAR_FUTURE
}

function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  return aStart.getTime() <= bEnd.getTime() && bStart.getTime() <= aEnd.getTime()
}

function dayBefore(d: Date) {
  const x = new Date(d)
  x.setDate(x.getDate() - 1)
  return x
}

function toDate(input: string) {
  const d = new Date(input)
  if (isNaN(d.getTime())) throw new ConflictException('Invalid date')
  return d
}

function toIso(d: Date) {
  return d.toISOString()
}

@Injectable()
export class EquipmentService {
  constructor(private readonly prisma: PrismaService) {}

  async createEquipment(user: AuthUser, dto: { name: string; type: EquipmentType; serialCode?: string; status?: EquipmentStatus }) {
    if (!user.roles.includes('coordinator') && !user.roles.includes('admin')) {
      throw new ForbiddenException('Only coordinators and admins can create equipment')
    }

    const equipment = await this.prisma.equipment.create({
      data: {
        name: dto.name,
        type: dto.type,
        serialCode: dto.serialCode || null,
        status: dto.status || EquipmentStatus.AVAILABLE,
      },
    })

    return equipment
  }

  private isAdmin(user: AuthUser) {
    return user.roles?.includes('admin')
  }

  async createMovement(
    user: AuthUser,
    equipmentId: number,
    dto: {
      startDate: string
      fromProjectId?: number | null
      toProjectId?: number | null
      notes?: string | null
      autoResolve?: boolean
      requestId?: number | null
      createdById?: number | null
    },
  ) {
    this.assertCanUseEquipment(user)

    const equipment = await this.prisma.equipment.findUnique({ where: { id: equipmentId } })
    if (!equipment) throw new NotFoundException('Equipment not found')

    const autoResolve = dto.autoResolve ?? true
    const start = toDate(dto.startDate)

    // Check for existing movements
    const existing = await (this.prisma as any).equipmentMovement.findFirst({
      where: { equipmentId },
      orderBy: { startDate: 'desc' },
    })

    // If there's an existing movement, allow creating a new one with autoResolve
    // This behaves like service scheduling - coordinator can override
    if (existing && !autoResolve) {
      throw new ConflictException('Equipment already has a movement event. Enable auto-resolve to override.')
    }

    const services = await this.prisma.equipmentService.findMany({
      where: {
        equipmentId,
        status: { in: [EquipmentServiceStatus.SCHEDULED, EquipmentServiceStatus.IN_PROGRESS] },
        scheduledEnd: { gte: start },
      },
      orderBy: { scheduledStart: 'asc' },
    })

    if (services.length > 0) {
      if (!autoResolve) throw new ConflictException('Movement overlaps a scheduled service/maintenance')
      for (const s of services) {
        if (s.status !== EquipmentServiceStatus.SCHEDULED) {
          throw new ConflictException('Movement overlaps a service/maintenance in progress')
        }
        await this.prisma.equipmentService.update({ where: { id: s.id }, data: { status: EquipmentServiceStatus.CANCELED } })
      }
    }

    const overlaps = await this.prisma.equipmentAssignment.findMany({
      where: {
        equipmentId,
        OR: [{ endDate: null }, { endDate: { gte: start } }],
      },
      orderBy: { startDate: 'asc' },
    })

    if (overlaps.length > 0 && !autoResolve) {
      throw new ConflictException('Movement overlaps an existing assignment')
    }

    for (const a of overlaps) {
      if (a.startDate.getTime() >= start.getTime()) {
        await this.prisma.equipmentAssignment.delete({ where: { id: a.id } })
      } else {
        const newEnd = dayBefore(start)
        await this.prisma.equipmentAssignment.update({ where: { id: a.id }, data: { endDate: newEnd } })
      }
    }

    const created = await (this.prisma as any).equipmentMovement.create({
      data: {
        equipmentId,
        startDate: start,
        notes: dto.notes ?? null,
        fromProjectId: dto.fromProjectId ?? null,
        toProjectId: dto.toProjectId ?? null,
        requestId: dto.requestId ?? null,
        createdById: dto.createdById ?? null,
      },
    })

    return { movement: created }
  }

  async getFleetEvents(user: AuthUser) {
    this.assertCanUseEquipment(user)
    const [assignments, services, movements] = await Promise.all([
      this.prisma.equipmentAssignment.findMany({ include: { project: { select: { id: true, name: true } } } }),
      this.prisma.equipmentService.findMany({}),
      (this.prisma as any).equipmentMovement.findMany({}),
    ])

    return {
      assignments: assignments.map((a) => ({
        id: a.id,
        equipmentId: a.equipmentId,
        projectId: a.projectId,
        projectName: (a as any).project?.name ?? null,
        startDate: a.startDate,
        endDate: a.endDate,
      })),
      services: services.map((s) => ({
        id: s.id,
        equipmentId: s.equipmentId,
        type: s.type,
        status: s.status,
        scheduledStart: s.scheduledStart,
        scheduledEnd: s.scheduledEnd,
        notes: s.notes ?? null,
      })),
      movements: (movements as any[]).map((m) => ({
        id: m.id,
        equipmentId: m.equipmentId,
        startDate: m.startDate,
        fromProjectId: m.fromProjectId ?? null,
        toProjectId: m.toProjectId ?? null,
        notes: m.notes ?? null,
      })),
    }
  }

  async listRequests(
    user: AuthUser,
    params: {
      status?: string
      type?: string
    },
  ) {
    this.assertCanUseEquipment(user)

    const where: any = {}
    if (params.status) where.status = params.status
    if (params.type) where.type = params.type

    const rows = await (this.prisma as any).equipmentRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: { id: true, name: true } },
        fromProject: { select: { id: true, name: true } },
        toProject: { select: { id: true, name: true } },
        equipment: { select: { id: true, name: true, type: true, serialCode: true } },
        requestedBy: { select: { id: true, username: true, email: true } },
        decidedBy: { select: { id: true, username: true, email: true } },
        assignment: true,
        movement: true,
      },
    })

    return rows
  }

  async createRequest(
    user: AuthUser,
    dto: {
      type: 'ASSIGNMENT' | 'MOVEMENT'
      projectId: number
      requestedType?: string | null
      equipmentId?: number | null
      startDate: string
      endDate?: string | null
      fromProjectId?: number | null
      toProjectId?: number | null
      notes?: string | null
      requestedById?: number
    },
  ) {
    this.assertCanUseEquipment(user)

    const project = await this.prisma.project.findUnique({ where: { id: Number(dto.projectId) } })
    if (!project) throw new NotFoundException('Project not found')

    const startDate = toDate(dto.startDate)
    const endDate = dto.endDate ? toDate(dto.endDate) : null
    if (endDate && endDate.getTime() < startDate.getTime()) throw new ConflictException('End date must be on/after start date')

    if (dto.type === 'ASSIGNMENT') {
      if (!dto.requestedType) throw new ConflictException('requestedType is required')
      if (!endDate) throw new ConflictException('endDate is required')
    }

    if (dto.type === 'MOVEMENT') {
      if (!dto.equipmentId) throw new ConflictException('equipmentId is required for movement')
      if (!dto.toProjectId) throw new ConflictException('toProjectId is required for movement')
    }

    let requestedById = Number(dto.requestedById ?? user?.id ?? 0)
    if (!requestedById) {
      const bryan = await this.prisma.user.findUnique({ where: { email: 'bryan@example.com' } })
      requestedById = bryan?.id ?? 0
    }
    if (!requestedById) {
      const anyUser = await this.prisma.user.findFirst({ orderBy: { id: 'asc' } })
      requestedById = anyUser?.id ?? 0
    }
    if (!requestedById) throw new ConflictException('requestedById is required')

    const created = await (this.prisma as any).equipmentRequest.create({
      data: {
        type: dto.type,
        status: 'PENDING',
        projectId: Number(dto.projectId),
        requestedType: dto.requestedType ?? null,
        equipmentId: dto.equipmentId ?? null,
        startDate,
        endDate,
        fromProjectId: dto.fromProjectId ?? null,
        toProjectId: dto.toProjectId ?? null,
        notes: dto.notes ?? null,
        requestedById,
      },
    })

    return created
  }

  async approveRequest(
    user: AuthUser,
    requestId: number,
    dto: {
      equipmentId?: number | null
      startDate?: string
      endDate?: string | null
      fromProjectId?: number | null
      toProjectId?: number | null
      notes?: string | null
      decisionNote?: string | null
      autoResolve?: boolean
      decidedById?: number | null
    },
  ) {
    this.assertCanUseEquipment(user)

    const req = await (this.prisma as any).equipmentRequest.findUnique({ where: { id: requestId } })
    if (!req) throw new NotFoundException('Request not found')
    if (req.status !== 'PENDING') throw new ConflictException('Request is not pending')

    let decidedById: number | null = dto.decidedById ?? user?.id ?? null
    if (!decidedById) {
      const eduardo = await this.prisma.user.findUnique({ where: { email: 'eduardo@example.com' } })
      decidedById = eduardo?.id ?? null
    }
    if (!decidedById) {
      const anyUser = await this.prisma.user.findFirst({ orderBy: { id: 'asc' } })
      decidedById = anyUser?.id ?? null
    }
    if (!decidedById) throw new ConflictException('decidedById is required')

    if (req.type === 'ASSIGNMENT') {
      const equipmentId = Number(dto.equipmentId ?? req.equipmentId)
      if (!equipmentId) throw new ConflictException('equipmentId is required to approve')
      const startDate = dto.startDate ?? toIso(req.startDate)
      const endDate = dto.endDate ?? (req.endDate ? toIso(req.endDate) : null)
      if (!endDate) throw new ConflictException('endDate is required to approve')

      const result = await this.createAssignment(
        { id: decidedById, roles: user?.roles ?? [] },
        equipmentId,
        {
          projectId: req.projectId,
          startDate,
          endDate,
          autoResolve: dto.autoResolve,
        },
      )

      const updated = await (this.prisma as any).equipmentRequest.update({
        where: { id: requestId },
        data: {
          status: 'APPROVED',
          equipmentId,
          startDate: toDate(startDate),
          endDate: toDate(endDate),
          decidedById,
          decidedAt: new Date(),
          decisionNote: dto.decisionNote ?? null,
          assignmentId: result.assignment.id,
        },
      })

      return { request: updated, assignment: result.assignment, autoResolved: result.autoResolved }
    }

    if (req.type === 'MOVEMENT') {
      const equipmentId = Number(dto.equipmentId ?? req.equipmentId)
      if (!equipmentId) throw new ConflictException('equipmentId is required to approve')

      const startDate = dto.startDate ?? toIso(req.startDate)
      const start = toDate(startDate)

      let fromProjectId = dto.fromProjectId ?? req.fromProjectId ?? null
      if (!fromProjectId) {
        const current = await this.prisma.equipmentAssignment.findFirst({
          where: {
            equipmentId,
            startDate: { lte: start },
            OR: [{ endDate: null }, { endDate: { gte: start } }],
          },
          orderBy: { startDate: 'desc' },
        })
        fromProjectId = current?.projectId ?? null
      }

      const toProjectId = dto.toProjectId ?? req.toProjectId ?? null
      if (!toProjectId) throw new ConflictException('toProjectId is required to approve')

      const movement = await this.createMovement(
        { id: decidedById, roles: user?.roles ?? [] },
        equipmentId,
        {
          startDate,
          fromProjectId,
          toProjectId,
          notes: dto.notes ?? req.notes ?? null,
          autoResolve: dto.autoResolve,
          requestId,
          createdById: decidedById,
        },
      )

      const updated = await (this.prisma as any).equipmentRequest.update({
        where: { id: requestId },
        data: {
          status: 'APPROVED',
          decidedById,
          decidedAt: new Date(),
          decisionNote: dto.decisionNote ?? null,
          equipmentId,
          fromProjectId,
          toProjectId,
        },
        include: { movement: true },
      })

      return { request: updated, movement: movement.movement }
    }

    throw new ConflictException('Unsupported request type')
  }

  async rejectRequest(
    user: AuthUser,
    requestId: number,
    dto: {
      decisionNote: string
      decidedById?: number | null
    },
  ) {
    this.assertCanUseEquipment(user)

    const req = await (this.prisma as any).equipmentRequest.findUnique({ where: { id: requestId } })
    if (!req) throw new NotFoundException('Request not found')
    if (req.status !== 'PENDING') throw new ConflictException('Request is not pending')

    let decidedById: number | null = dto.decidedById ?? user?.id ?? null
    if (!decidedById) {
      const eduardo = await this.prisma.user.findUnique({ where: { email: 'eduardo@example.com' } })
      decidedById = eduardo?.id ?? null
    }
    if (!decidedById) {
      const anyUser = await this.prisma.user.findFirst({ orderBy: { id: 'asc' } })
      decidedById = anyUser?.id ?? null
    }
    if (!decidedById) throw new ConflictException('decidedById is required')

    const updated = await (this.prisma as any).equipmentRequest.update({
      where: { id: requestId },
      data: {
        status: 'REJECTED',
        decidedById,
        decidedAt: new Date(),
        decisionNote: dto.decisionNote,
      },
    })

    return updated
  }

  private isFieldManager(user: AuthUser) {
    return user.roles?.includes('field manager')
  }

  private isCoordinator(user: AuthUser) {
    return user.roles?.includes('coordinator')
  }

  private assertCanUseEquipment(user: AuthUser) {
    // Local dev/testing: several controllers run with auth disabled.
    // If there's no authenticated user/roles, allow access.
    if (!user || !user.id || (user.roles?.length ?? 0) === 0) return
    if (this.isAdmin(user) || this.isFieldManager(user) || this.isCoordinator(user)) return
    throw new ForbiddenException()
  }

  private async findMovementBlockingRange(equipmentId: number, start: Date, end: Date) {
    // Movement is start-date-only and blocks indefinitely from its start.
    const movement = await (this.prisma as any).equipmentMovement.findFirst({
      where: {
        equipmentId,
        startDate: { lte: end },
      },
      orderBy: { startDate: 'desc' },
    })

    if (!movement) return null
    return movement as { id: number; startDate: Date; notes: string | null; fromProjectId: number | null; toProjectId: number | null }
  }

  async listEquipment(
    user: AuthUser,
    params: {
      q?: string
      type?: string
      state?: string
    },
  ) {
    this.assertCanUseEquipment(user)
    const today = new Date()

    const where: any = {}
    if (params.type && params.type !== 'ALL') {
      where.type = params.type
    }
    if (params.q) {
      where.OR = [
        { name: { contains: params.q, mode: 'insensitive' } },
        { serialCode: { contains: params.q, mode: 'insensitive' } },
      ]
    }

    const equipment = await (this.prisma as any).equipment.findMany({
      where,
      orderBy: { id: 'asc' },
      include: {
        assignments: {
          where: {
            OR: [{ endDate: null }, { endDate: { gte: today } }],
          },
          include: { project: { select: { id: true, name: true } } },
          orderBy: { startDate: 'asc' },
        },
        services: {
          where: {
            status: { in: [EquipmentServiceStatus.SCHEDULED, EquipmentServiceStatus.IN_PROGRESS] },
            scheduledEnd: { gte: today },
          },
          orderBy: { scheduledStart: 'asc' },
        },
        movements: {
          orderBy: { startDate: 'asc' },
        },
      },
    })

    const rows = equipment.map((e) => {
      const currentAssignment = e.assignments.find(
        (a) => a.startDate.getTime() <= today.getTime() && endOrFuture(a.endDate).getTime() >= today.getTime(),
      )
      const activeService = e.services.find(
        (s) => s.scheduledStart.getTime() <= today.getTime() && s.scheduledEnd.getTime() >= today.getTime(),
      )
      const nextService = e.services.find((s) => s.scheduledStart.getTime() > today.getTime())

      const activeMovement = (e as any).movements
        ?.filter((m: any) => m.startDate.getTime() <= today.getTime())
        .sort((a: any, b: any) => b.startDate.getTime() - a.startDate.getTime())[0]
      const nextMovement = (e as any).movements
        ?.filter((m: any) => m.startDate.getTime() > today.getTime())
        .sort((a: any, b: any) => a.startDate.getTime() - b.startDate.getTime())[0]

      const serviceForState = activeService || nextService
      const state = activeMovement || nextMovement
        ? 'MOVEMENT'
        : serviceForState
          ? serviceForState.type === EquipmentServiceType.REPAIR
            ? 'MAINTENANCE'
            : 'SERVICE_SCHEDULED'
          : currentAssignment
            ? 'ASSIGNED'
            : 'AVAILABLE'

      return {
        id: e.id,
        name: e.name,
        serialCode: e.serialCode,
        type: e.type,
        status: e.status,
        state,
        currentAssignment: currentAssignment
          ? {
              id: currentAssignment.id,
              projectId: currentAssignment.projectId,
              projectName: (currentAssignment as any).project?.name ?? null,
              startDate: currentAssignment.startDate,
              endDate: currentAssignment.endDate,
            }
          : null,
        nextService: nextService
          ? {
              id: nextService.id,
              type: nextService.type,
              status: nextService.status,
              scheduledStart: nextService.scheduledStart,
              scheduledEnd: nextService.scheduledEnd,
            }
          : null,
        movement: activeMovement
          ? {
              id: activeMovement.id,
              startDate: activeMovement.startDate,
              fromProjectId: activeMovement.fromProjectId ?? null,
              toProjectId: activeMovement.toProjectId ?? null,
              notes: activeMovement.notes ?? null,
              kind: 'ACTIVE' as const,
            }
          : nextMovement
            ? {
                id: nextMovement.id,
                startDate: nextMovement.startDate,
                fromProjectId: nextMovement.fromProjectId ?? null,
                toProjectId: nextMovement.toProjectId ?? null,
                notes: nextMovement.notes ?? null,
                kind: 'UPCOMING' as const,
              }
            : null,
      }
    })

    if (params.state && params.state !== 'ALL') {
      return rows.filter((r) => r.state === params.state)
    }

    return rows
  }

  async getEquipment(user: AuthUser, equipmentId: number) {
    this.assertCanUseEquipment(user)
    const e = await (this.prisma as any).equipment.findUnique({
      where: { id: equipmentId },
      include: {
        assignments: {
          include: { project: { select: { id: true, name: true } } },
          orderBy: { startDate: 'desc' },
        },
        services: { orderBy: { scheduledStart: 'desc' } },
        movements: { orderBy: { startDate: 'desc' } },
      },
    })
    if (!e) throw new NotFoundException('Equipment not found')
    return e
  }

  async getTimeline(user: AuthUser, equipmentId: number) {
    this.assertCanUseEquipment(user)
    const e = await (this.prisma as any).equipment.findUnique({
      where: { id: equipmentId },
      include: {
        assignments: { include: { project: { select: { id: true, name: true } } } },
        services: true,
        movements: true,
      },
    })
    if (!e) throw new NotFoundException('Equipment not found')

    const events = [
      ...e.assignments.map((a) => ({
        kind: 'ASSIGNMENT' as const,
        id: a.id,
        start: a.startDate,
        end: a.endDate,
        projectId: a.projectId,
        projectName: (a as any).project?.name ?? null,
      })),
      ...e.services.map((s) => ({
        kind: 'SERVICE' as const,
        id: s.id,
        start: s.scheduledStart,
        end: s.scheduledEnd,
        type: s.type,
        status: s.status,
        notes: s.notes,
      })),
      ...(e as any).movements.map((m: any) => ({
        kind: 'MOVEMENT' as const,
        id: m.id,
        start: m.startDate,
        end: null as null,
        fromProjectId: m.fromProjectId ?? null,
        toProjectId: m.toProjectId ?? null,
        notes: m.notes ?? null,
      })),
    ].sort((a, b) => a.start.getTime() - b.start.getTime())

    return {
      equipment: { id: e.id, name: e.name, serialCode: e.serialCode, type: e.type },
      events,
    }
  }

  async createAssignment(
    user: AuthUser,
    equipmentId: number,
    dto: {
      projectId: number
      startDate: string
      endDate?: string | null
      autoResolve?: boolean
    },
  ) {
    this.assertCanUseEquipment(user)

    const equipment = await this.prisma.equipment.findUnique({ where: { id: equipmentId } })
    if (!equipment) throw new NotFoundException('Equipment not found')

    const project = await this.prisma.project.findUnique({ where: { id: Number(dto.projectId) } })
    if (!project) throw new NotFoundException('Project not found')

    const autoResolve = dto.autoResolve ?? true

    const startDate = toDate(dto.startDate)
    const endDateParsed = dto.endDate ? toDate(dto.endDate) : null
    if (endDateParsed && endDateParsed.getTime() < startDate.getTime()) {
      throw new ConflictException('End date must be on/after start date')
    }

    let finalEndDate: Date | null = endDateParsed

    const newRangeEnd = endOrFuture(finalEndDate)

    // Block/adjust for movement (movement blocks indefinitely from its start date)
    const blockingMovement = await this.findMovementBlockingRange(equipmentId, startDate, newRangeEnd)
    if (blockingMovement) {
      if (!autoResolve) throw new ConflictException('Movement conflict. Enable auto-resolve to override.')
      // Allow movement override with autoResolve - coordinator can create assignment despite movement
      // This behaves like service scheduling - coordinator has authority to override
    }

    // Block/adjust for service windows (beta: auto-resolve only if service begins after assignment start)
    const overlappingServices = await this.prisma.equipmentService.findMany({
      where: {
        equipmentId,
        status: { in: [EquipmentServiceStatus.SCHEDULED, EquipmentServiceStatus.IN_PROGRESS] },
      },
      orderBy: { scheduledStart: 'asc' },
    })

    const conflictingServices = overlappingServices.filter((s) =>
      rangesOverlap(startDate, newRangeEnd, s.scheduledStart, s.scheduledEnd),
    )

    if (conflictingServices.length > 0) {
      if (!autoResolve) throw new ConflictException('Service/maintenance conflict')
      const earliest = conflictingServices[0]
      if (earliest.scheduledStart.getTime() <= startDate.getTime()) {
        throw new ConflictException('Equipment is unavailable due to a service/maintenance window')
      }
      const cappedEnd = dayBefore(earliest.scheduledStart)
      if (cappedEnd.getTime() < startDate.getTime()) {
        throw new ConflictException('Assignment would be zero-length due to service/maintenance conflict')
      }
      finalEndDate = cappedEnd
    }

    // Resolve overlapping assignments
    const newEndForOverlap = endOrFuture(finalEndDate)
    const overlaps = await this.prisma.equipmentAssignment.findMany({
      where: {
        equipmentId,
        startDate: { lte: newEndForOverlap },
        OR: [{ endDate: null }, { endDate: { gte: startDate } }],
      },
      orderBy: { startDate: 'asc' },
    })

    const modified: Array<{ id: number; action: 'ENDED' | 'DELETED'; newEndDate?: Date | null }> = []

    if (overlaps.length > 0 && !autoResolve) {
      throw new ConflictException('Equipment already assigned for the selected dates')
    }

    for (const a of overlaps) {
      if (a.startDate.getTime() >= startDate.getTime()) {
        await this.prisma.equipmentAssignment.delete({ where: { id: a.id } })
        modified.push({ id: a.id, action: 'DELETED' })
      } else {
        const newEnd = dayBefore(startDate)
        if (a.endDate && a.endDate.getTime() <= newEnd.getTime()) continue
        await this.prisma.equipmentAssignment.update({
          where: { id: a.id },
          data: { endDate: newEnd },
        })
        modified.push({ id: a.id, action: 'ENDED', newEndDate: newEnd })
      }
    }

    const created = await this.prisma.equipmentAssignment.create({
      data: {
        equipmentId,
        projectId: Number(dto.projectId),
        startDate,
        endDate: finalEndDate,
      },
    })

    return { assignment: created, autoResolved: modified }
  }

  async createService(
    user: AuthUser,
    equipmentId: number,
    dto: {
      type: EquipmentServiceType
      scheduledStart: string
      scheduledEnd: string
      notes?: string | null
      autoResolve?: boolean
    },
  ) {
    this.assertCanUseEquipment(user)

    const equipment = await this.prisma.equipment.findUnique({ where: { id: equipmentId } })
    if (!equipment) throw new NotFoundException('Equipment not found')

    const autoResolve = dto.autoResolve ?? true

    const start = toDate(dto.scheduledStart)
    let end = toDate(dto.scheduledEnd)
    if (end.getTime() < start.getTime()) throw new ConflictException('scheduledEnd must be on/after scheduledStart')

    const blockingMovement = await this.findMovementBlockingRange(equipmentId, start, end)
    if (blockingMovement) {
      if (!autoResolve) throw new ConflictException('Movement conflict')
      if (blockingMovement.startDate.getTime() <= start.getTime()) {
        throw new ConflictException('Equipment is unavailable due to a movement event')
      }
      const cappedEnd = dayBefore(blockingMovement.startDate)
      if (cappedEnd.getTime() < start.getTime()) {
        throw new ConflictException('Service window would be zero-length due to movement conflict')
      }
      // Cap requested end
      if (cappedEnd.getTime() < end.getTime()) {
        dto = { ...dto, scheduledEnd: toIso(cappedEnd) }
        end = toDate(dto.scheduledEnd)
      }
    }

    const existingServices = await this.prisma.equipmentService.findMany({
      where: {
        equipmentId,
        status: { in: [EquipmentServiceStatus.SCHEDULED, EquipmentServiceStatus.IN_PROGRESS] },
      },
      orderBy: { scheduledStart: 'asc' },
    })

    const overlappingServices = existingServices.filter((s) => rangesOverlap(start, end, s.scheduledStart, s.scheduledEnd))

    const serviceAutoResolved: Array<{ id: number; action: 'CANCELED' }> = []

    if (overlappingServices.length > 0) {
      if (!autoResolve) throw new ConflictException('Overlapping service/maintenance already scheduled')

      for (const s of overlappingServices) {
        if (s.status !== EquipmentServiceStatus.SCHEDULED) {
          throw new ConflictException('Overlapping service/maintenance in progress')
        }
        await this.prisma.equipmentService.update({
          where: { id: s.id },
          data: { status: EquipmentServiceStatus.CANCELED },
        })
        serviceAutoResolved.push({ id: s.id, action: 'CANCELED' })
      }
    }

    const overlaps = await this.prisma.equipmentAssignment.findMany({
      where: {
        equipmentId,
        startDate: { lte: end },
        OR: [{ endDate: null }, { endDate: { gte: start } }],
      },
      orderBy: { startDate: 'asc' },
    })

    const assignmentAutoResolved: Array<{ id: number; action: 'ENDED' | 'DELETED'; newEndDate?: Date | null }> = []

    if (overlaps.length > 0 && !autoResolve) {
      throw new ConflictException('Service/maintenance overlaps an existing assignment')
    }

    for (const a of overlaps) {
      if (a.startDate.getTime() >= start.getTime()) {
        await this.prisma.equipmentAssignment.delete({ where: { id: a.id } })
        assignmentAutoResolved.push({ id: a.id, action: 'DELETED' })
      } else {
        const newEnd = dayBefore(start)
        await this.prisma.equipmentAssignment.update({ where: { id: a.id }, data: { endDate: newEnd } })
        assignmentAutoResolved.push({ id: a.id, action: 'ENDED', newEndDate: newEnd })
      }
    }

    const created = await this.prisma.equipmentService.create({
      data: {
        equipmentId,
        type: dto.type,
        status: EquipmentServiceStatus.SCHEDULED,
        scheduledStart: start,
        scheduledEnd: toDate(dto.scheduledEnd),
        notes: dto.notes ?? null,
      },
    })

    return {
      service: created,
      autoResolved: {
        assignments: assignmentAutoResolved,
        services: serviceAutoResolved,
      },
    }
  }
}
