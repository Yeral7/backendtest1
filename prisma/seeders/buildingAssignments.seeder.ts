import type { PrismaClient } from '@prisma/client'

// Seeds a sample BuildingAssignment
// - Assigns viewer@example.com as subcontractor to building id=1
export const seedBuildingAssignments = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  if (!project) return

  const hector = await prisma.user.findUnique({ where: { email: 'hector@example.com' } })
  const marisol = await prisma.user.findUnique({ where: { email: 'marisol.sarmiento@example.com' } })
  const cuevas = await prisma.user.findUnique({ where: { email: 'cuevas@example.com' } })
  if (!hector || !marisol || !cuevas) return

  const subs = [hector.id, marisol.id, cuevas.id]

  const buildings = await prisma.building.findMany({ where: { projectId: project.id } })
  for (const b of buildings) {
    for (const subId of subs) {
      const existing = await prisma.buildingAssignment.findFirst({
        where: { buildingId: b.id, subcontractorId: subId },
      })
      if (!existing) {
        await prisma.buildingAssignment.create({
          data: {
            buildingId: b.id,
            subcontractorId: subId,
          },
        })
      }
    }
  }
}
