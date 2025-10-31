import type { PrismaClient } from '@prisma/client'

// Seeds a sample ElevationProgressReview entry
// - Uses elevation id=1 and decidedBy = admin@example.com
// - weekStart is a fixed date so upsert stays idempotent
export const seedElevationProgressReviews = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  const cecilia = await prisma.user.findUnique({ where: { email: 'cecilia@example.com' } })
  if (!project || !cecilia) return

  const weekStart = new Date('2025-10-20')

  const entries: Array<{ building: string; elevation: string; percent: string; notes?: string }> = [
    { building: 'BLDG 1', elevation: 'West – South', percent: '100.00' },
    { building: 'BLDG 1', elevation: 'East – North', percent: '100.00' },
    { building: 'BLDG 2', elevation: 'South – East', percent: '98.00', notes: 'Pendiente: Juliet Balconies por roof de metal' },
    { building: 'BLDG 2', elevation: 'North – West', percent: '99.00', notes: 'Pendiente entrada de escaleras, aún no instalan puerta' },
    { building: 'BLDG 3', elevation: 'South – East', percent: '98.00', notes: 'Pendiente: Juliet Balconies por roof de metal' },
    { building: 'BLDG 3', elevation: 'North – West', percent: '99.00', notes: 'Pendiente entrada de escaleras, aún no instalan puerta' },
    { building: 'BLDG 4', elevation: 'East – North', percent: '94.00', notes: 'Pendiente: Juliet Balconies por roof de metal' },
    { building: 'BLDG 4', elevation: 'West – South', percent: '95.00', notes: 'Pendiente entradas de escaleras por puerta y parapeto por aluminio que le falta poner a rufero' },
    { building: 'BLDG 5', elevation: 'East – North', percent: '60.00', notes: 'Cielos sin sheetrock, Juliet balconies sin puerta y roof de metal' },
    { building: 'BLDG 5', elevation: 'West – South', percent: '90.00', notes: 'Cielos sin sheetrock, Juliet balconies sin puerta y roof de metal' },
    { building: 'BLDG 6', elevation: 'East – North', percent: '15.00' },
    { building: 'BLDG 6', elevation: 'West – South', percent: '10.00', notes: 'Solo el roof' },
    { building: 'POOLHOUSE', elevation: 'Exterior', percent: '90.00', notes: 'Paredes exteriores 90%. Cielo y una pared de madera ya instaladas.' },
    { building: 'MAINTENANCE HOUSE', elevation: 'Exterior', percent: '40.00', notes: 'Paredes exteriores 40%' },
    { building: 'MAIL PAVILION 1', elevation: 'Exterior', percent: '0.00', notes: 'Están poniendo bloques y estructura de metal' },
    { building: 'MAIL PAVILION 2', elevation: 'Exterior', percent: '0.00', notes: 'Están poniendo bloques y estructura de metal' },
  ]

  for (const e of entries) {
    const building = await prisma.building.findFirst({ where: { name: e.building, projectId: project.id } })
    if (!building) continue
    const elevation = await prisma.elevation.findFirst({ where: { name: e.elevation, buildingId: building.id } })
    if (!elevation) continue

    await prisma.elevationProgressReview.upsert({
      where: { elevationId_weekStart: { elevationId: elevation.id, weekStart } },
      update: { percentComplete: e.percent, notes: e.notes ?? undefined, decidedBy: cecilia.id },
      create: {
        elevationId: elevation.id,
        weekStart,
        percentComplete: e.percent,
        decidedBy: cecilia.id,
        notes: e.notes ?? undefined,
      },
    })
  }
}
