import type { PrismaClient } from '@prisma/client'

// Seeds a minimal Project
// - Links to an existing user (created by users.seeder.ts) via createdBy
export const seedProjects = async (prisma: PrismaClient) => {
  // Look up a creator by a known unique field (email)
  const cecilia = await prisma.user.findUnique({ where: { email: 'cecilia@novel.local' } })

  await prisma.project.upsert({
    where: { id: 1 },
    update: {
      name: 'Novel River District',
      description: 'Seeded Novel River District project',
      createdBy: cecilia?.id ?? undefined,
    },
    create: {
      // Required
      name: 'Novel River District',
      // Optional
      description: 'Seeded Novel River District project',
      createdBy: cecilia?.id, // nullable in schema
    },
  })
}
