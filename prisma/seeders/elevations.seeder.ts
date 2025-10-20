import type { PrismaClient } from '@prisma/client'

// Seeds a minimal Elevation under Building id=1
// - Requires a Building to exist (seeded by buildings.seeder.ts)
export const seedElevations = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  if (!project) return // skip if project missing

  const defs: Record<string, Array<{ name: string; code: string }>> = {
    'BLDG 1': [
      { name: 'West – South', code: 'WS' },
      { name: 'East – North', code: 'EN' },
    ],
    'BLDG 2': [
      { name: 'South – East', code: 'SE' },
      { name: 'North – West', code: 'NW' },
    ],
    'BLDG 3': [
      { name: 'South – East', code: 'SE' },
      { name: 'North – West', code: 'NW' },
    ],
    'BLDG 4': [
      { name: 'East – North', code: 'EN' },
      { name: 'West – South', code: 'WS' },
    ],
    'BLDG 5': [
      { name: 'East – North', code: 'EN' },
      { name: 'West – South', code: 'WS' },
    ],
    'BLDG 6': [
      { name: 'East – North', code: 'EN' },
      { name: 'West – South', code: 'WS' },
    ],
    'BLDG 7': [
      { name: 'East – North', code: 'EN' },
      { name: 'West – South', code: 'WS' },
    ],
    'POOLHOUSE': [
      { name: 'Exterior', code: 'EXT' },
    ],
    'MAINTENANCE HOUSE': [
      { name: 'Exterior', code: 'EXT' },
    ],
    'MAIL PAVILION 1': [
      { name: 'Exterior', code: 'EXT' },
    ],
    'MAIL PAVILION 2': [
      { name: 'Exterior', code: 'EXT' },
    ],
  }

  for (const [buildingName, elevationNames] of Object.entries(defs)) {
    const building = await prisma.building.findFirst({ where: { name: buildingName, projectId: project.id } })
    if (!building) continue
    for (const { name, code } of elevationNames) {
      const existing = await prisma.elevation.findFirst({ where: { name, buildingId: building.id } })
      if (!existing) {
        await prisma.elevation.create({ data: { name, buildingId: building.id, code } })
      }
    }
  }
}
