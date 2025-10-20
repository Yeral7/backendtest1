import type { PrismaClient } from '@prisma/client'

// Seeds a sample BuildingAssignment
// - Assigns viewer@example.com as subcontractor to building id=1
export const seedBuildingAssignments = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  if (!project) return

  const hector = await prisma.user.findUnique({ where: { email: 'hector@crew.local' } })
  const marisol = await prisma.user.findUnique({ where: { email: 'marisol.sarmiento@crew.local' } })
  const cuevas = await prisma.user.findUnique({ where: { email: 'cuevas@crew.local' } })
  if (!hector || !marisol || !cuevas) return

  const subs = [hector.id, marisol.id, cuevas.id]
  const startDate = new Date('2025-10-01')

  const buildings = await prisma.building.findMany({ where: { projectId: project.id } })
  for (const b of buildings) {
    for (const subId of subs) {
      const existing = await prisma.buildingAssignment.findFirst({
        where: { buildingId: b.id, subcontractorId: subId, startDate },
      })
      if (!existing) {
        await prisma.buildingAssignment.create({
          data: {
            buildingId: b.id,
            subcontractorId: subId,
            startDate,
            endDate: null,
          },
        })
      }
    }
  }
}
