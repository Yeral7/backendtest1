import type { PrismaClient } from '@prisma/client'

// Seeds project memberships (ProjectUser join table)
// - Adds both admin and viewer to project id=1
export const seedProjectUsers = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  const cecilia = await prisma.user.findUnique({ where: { email: 'cecilia@example.com' } })
  const hector = await prisma.user.findUnique({ where: { email: 'hector@example.com' } })
  const marisol = await prisma.user.findUnique({ where: { email: 'marisol.sarmiento@example.com' } })
  const cuevas = await prisma.user.findUnique({ where: { email: 'cuevas@example.com' } })
  if (!project || !cecilia || !hector || !marisol || !cuevas) return

  const members = [cecilia, hector, marisol, cuevas]
  for (const m of members) {
    await prisma.projectUser.upsert({
      where: { projectId_userId: { projectId: project.id, userId: m.id } },
      update: {},
      create: { projectId: project.id, userId: m.id },
    })
  }
}
