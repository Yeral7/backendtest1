import type { PrismaClient } from '@prisma/client'

// Seeds a sample BuildingAssignment
// - Assign each known subcontractor to 2 random distinct buildings in the sample project
export const seedBuildingAssignments = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  if (!project) return

  const hector = await prisma.user.findUnique({ where: { email: 'hector@example.com' } })
  const marisol = await prisma.user.findUnique({ where: { email: 'marisol.sarmiento@example.com' } })
  const cuevas = await prisma.user.findUnique({ where: { email: 'cuevas@example.com' } })
  if (!hector || !marisol || !cuevas) return

  const subs = [hector.id, marisol.id, cuevas.id]

  const buildings = await prisma.building.findMany({ where: { projectId: project.id } })
  if (buildings.length === 0) return

  // Helper to pick 2 random distinct buildings
  const pickTwo = () => {
    if (buildings.length <= 2) return buildings.map((b) => b.id)
    const firstIdx = Math.floor(Math.random() * buildings.length)
    let secondIdx = Math.floor(Math.random() * buildings.length)
    while (secondIdx === firstIdx) secondIdx = Math.floor(Math.random() * buildings.length)
    return [buildings[firstIdx].id, buildings[secondIdx].id]
  }

  for (const subId of subs) {
    const [b1, b2] = pickTwo()
    for (const bId of [b1, b2]) {
      const existing = await prisma.buildingAssignment.findFirst({
        where: { buildingId: bId, subcontractorId: subId },
      })
      if (!existing) {
        await prisma.buildingAssignment.create({ data: { buildingId: bId, subcontractorId: subId } })
      }
    }
  }
}
