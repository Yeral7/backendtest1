import type { PrismaClient } from '@prisma/client'

export const seedEquipmentCoordination = async (prisma: PrismaClient) => {
  // Required references
  const projects = await prisma.project.findMany({ where: { id: { in: [1, 2, 3, 4, 5, 6] } }, select: { id: true } })
  if (projects.length === 0) return

  const resetSequence = async (table: string) => {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1));`,
    )
  }

  const eduardo = await prisma.user.findUnique({ where: { email: 'eduardo@example.com' } })
  const bryan = await prisma.user.findUnique({ where: { email: 'bryan@example.com' } })

  // Fleet
  const fleet = [
    { id: 1, name: 'Manlift - Orange Lift #1', serialCode: 'ML-554433', type: 'MANLIFT' as const },
    { id: 2, name: 'Manlift - Boom Lift #4', serialCode: 'ML-98722', type: 'MANLIFT' as const },
    { id: 3, name: 'Forklift - Yard #1', serialCode: 'FK-001', type: 'FORKLIFT' as const },
    { id: 4, name: 'Service Van #2', serialCode: 'VAN-2211', type: 'VAN' as const },
    { id: 5, name: 'Delivery Truck', serialCode: 'TRK-100', type: 'TRUCK' as const },
    { id: 6, name: 'Forklift - Warehouse #2', serialCode: 'FK-114', type: 'FORKLIFT' as const },
    { id: 7, name: 'Manlift - Scissor #2', serialCode: 'ML-221', type: 'MANLIFT' as const },
  ]

  for (const e of fleet) {
    await prisma.equipment.upsert({
      where: { id: e.id },
      update: { name: e.name, serialCode: e.serialCode, type: e.type },
      create: { id: e.id, name: e.name, serialCode: e.serialCode, type: e.type },
    })
  }

  const today = new Date()
  const d = (days: number) => {
    const x = new Date(today)
    x.setDate(x.getDate() + days)
    return x
  }

  // Assignments (active)
  await prisma.equipmentAssignment.upsert({
    where: { id: 1 },
    update: { equipmentId: 2, projectId: 1, startDate: d(-5), endDate: d(20) },
    create: { id: 1, equipmentId: 2, projectId: 1, startDate: d(-5), endDate: d(20) },
  })
  await prisma.equipmentAssignment.upsert({
    where: { id: 2 },
    update: { equipmentId: 5, projectId: 4, startDate: d(-2), endDate: d(10) },
    create: { id: 2, equipmentId: 5, projectId: 4, startDate: d(-2), endDate: d(10) },
  })

  // Services
  await prisma.equipmentService.upsert({
    where: { id: 1 },
    update: {
      equipmentId: 2,
      type: 'ROUTINE',
      status: 'SCHEDULED',
      scheduledStart: d(14),
      scheduledEnd: d(21),
      notes: 'Quarterly inspection + hydraulics check',
    },
    create: {
      id: 1,
      equipmentId: 2,
      type: 'ROUTINE',
      status: 'SCHEDULED',
      scheduledStart: d(14),
      scheduledEnd: d(21),
      notes: 'Quarterly inspection + hydraulics check',
    },
  })
  await prisma.equipmentService.upsert({
    where: { id: 2 },
    update: {
      equipmentId: 4,
      type: 'REPAIR',
      status: 'IN_PROGRESS',
      scheduledStart: d(-1),
      scheduledEnd: d(6),
      notes: 'Oil leak - shop repair',
    },
    create: {
      id: 2,
      equipmentId: 4,
      type: 'REPAIR',
      status: 'IN_PROGRESS',
      scheduledStart: d(-1),
      scheduledEnd: d(6),
      notes: 'Oil leak - shop repair',
    },
  })

  // A pending assignment request (FM -> Coordinator)
  await (prisma as any).equipmentRequest.upsert({
    where: { id: 1 },
    update: {
      type: 'ASSIGNMENT',
      status: 'PENDING',
      projectId: 4,
      requestedType: 'MANLIFT',
      equipmentId: null,
      startDate: d(2),
      endDate: d(12),
      notes: 'Need manlift for exterior work',
      requestedById: bryan?.id ?? 1,
    },
    create: {
      id: 1,
      type: 'ASSIGNMENT',
      status: 'PENDING',
      projectId: 4,
      requestedType: 'MANLIFT',
      equipmentId: null,
      startDate: d(2),
      endDate: d(12),
      notes: 'Need manlift for exterior work',
      requestedById: bryan?.id ?? 1,
    },
  })

  // A pending movement request (with equipment selected)
  await (prisma as any).equipmentRequest.upsert({
    where: { id: 2 },
    update: {
      type: 'MOVEMENT',
      status: 'PENDING',
      projectId: 2,
      requestedType: null,
      equipmentId: 3,
      startDate: d(3),
      endDate: null,
      fromProjectId: 1,
      toProjectId: 2,
      notes: 'Transfer forklift to Eastside',
      requestedById: bryan?.id ?? 1,
    },
    create: {
      id: 2,
      type: 'MOVEMENT',
      status: 'PENDING',
      projectId: 2,
      requestedType: null,
      equipmentId: 3,
      startDate: d(3),
      endDate: null,
      fromProjectId: 1,
      toProjectId: 2,
      notes: 'Transfer forklift to Eastside',
      requestedById: bryan?.id ?? 1,
    },
  })

  // One approved movement (to validate MOVEMENT state + conflicts)
  // Create movement and link it to a request
  await (prisma as any).equipmentMovement.upsert({
    where: { id: 1 },
    update: {
      equipmentId: 6,
      startDate: d(5),
      fromProjectId: 4,
      toProjectId: 5,
      notes: 'Move forklift for awarded project',
      createdById: eduardo?.id ?? null,
    },
    create: {
      id: 1,
      equipmentId: 6,
      startDate: d(5),
      fromProjectId: 4,
      toProjectId: 5,
      notes: 'Move forklift for awarded project',
      createdById: eduardo?.id ?? null,
    },
  })

  await resetSequence('equipment')
  await resetSequence('equipment_assignments')
  await resetSequence('equipment_services')
  await resetSequence('equipment_requests')
  await resetSequence('equipment_movements')
}
