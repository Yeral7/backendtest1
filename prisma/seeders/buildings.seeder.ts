import type { PrismaClient } from '@prisma/client'

// Seeds a minimal Building
// - Requires a Project to exist (project id=1 seeded by projects.seeder.ts)
export const seedBuildings = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  if (!project) return // skip if project missing

  const names = [
    'BLDG 1',
    'BLDG 2',
    'BLDG 3',
    'BLDG 4',
    'BLDG 5',
    'BLDG 6',
    'BLDG 7',
    'POOLHOUSE',
    'MAINTENANCE HOUSE',
    'MAIL PAVILION 1',
    'MAIL PAVILION 2',
  ]

  for (const name of names) {
    const existing = await prisma.building.findFirst({ where: { name, projectId: project.id } })
    if (!existing) {
      await prisma.building.create({ data: { name, projectId: project.id } })
    }
  }
}
