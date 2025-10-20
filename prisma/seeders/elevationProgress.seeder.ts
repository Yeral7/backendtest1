import type { PrismaClient } from '@prisma/client'

// Seeds a minimal ElevationProgress row
// - Links to project id=1, building id=1, elevation id=1
// - Uses submittedBy = admin@example.com (if exists)
export const seedElevationProgress = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  if (!project) return

  const building = await prisma.building.findFirst({ where: { name: 'BLDG 7', projectId: project.id } })
  if (!building) return

  let elevation = await prisma.elevation.findFirst({ where: { name: 'East – North', buildingId: building.id } })
  if (!elevation) elevation = await prisma.elevation.findFirst({ where: { buildingId: building.id } })

  const submitter = await prisma.user.findUnique({ where: { email: 'hector@example.com' } })

  const existing = await prisma.elevationProgress.findFirst({
    where: { buildingId: building.id, notes: '90% fascias' },
  })
  if (existing) return

  await prisma.elevationProgress.create({
    data: {
      projectId: project.id,
      buildingId: building.id,
      elevationId: elevation?.id ?? null,
      submittedBy: submitter?.id ?? null,
      date: new Date('2025-09-22'),
      notes: '90% fascias',
    },
  })
}
