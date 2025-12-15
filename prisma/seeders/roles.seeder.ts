import type { PrismaClient } from '@prisma/client'

export const seedRoles = async (prisma: PrismaClient) => {
  const names = ['admin', 'coordinator', 'subcontractor', 'field manager', 'viewer']
  for (const name of names) {
    await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name },
    })
  }
}
