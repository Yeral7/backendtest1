import type { PrismaClient } from '@prisma/client'

// Seeds a minimal application (e.g., "Board & Batten")
// - applicationType is a BIGINT, use BigInt(...) or 1n
export const seedApplications = async (prisma: PrismaClient) => {
  const apps = [
    { name: 'Lap Siding 8.25" Install', applicationType: BigInt(1) },
    { name: 'Soffit Install', applicationType: BigInt(2) },
    { name: 'Panel Install', applicationType: BigInt(3) },
  ]

  for (const a of apps) {
    await prisma.application.upsert({
      where: { name: a.name },
      update: { applicationType: a.applicationType },
      create: { name: a.name, applicationType: a.applicationType },
    })
  }
}
