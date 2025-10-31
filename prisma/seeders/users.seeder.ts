import type { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcrypt'

export const seedUsers = async (prisma: PrismaClient) => {
  const passwordHash = await bcrypt.hash('Password123!', 10)

  // Ensure base roles exist
  const adminRole = await prisma.role.findUnique({ where: { name: 'admin' } })
  const fieldManagerRole = await prisma.role.findUnique({ where: { name: 'field manager' } })
  const subcontractorRole = await prisma.role.findUnique({ where: { name: 'subcontractor' } })
  const viewerRole = await prisma.role.findUnique({ where: { name: 'viewer' } })
  if (!adminRole || !fieldManagerRole || !subcontractorRole || !viewerRole) throw new Error('Base roles missing. Run seedRoles first.')

  // Upsert users
  const cecilia = await prisma.user.upsert({
    where: { email: 'cecilia@example.com' },
    update: {},
    create: { email: 'cecilia@example.com', username: 'cecilia', passwordHash },
  })

  const hector = await prisma.user.upsert({
    where: { email: 'hector@example.com' },
    update: {},
    create: { email: 'hector@example.com', username: 'hector', passwordHash },
  })

  const marisol = await prisma.user.upsert({
    where: { email: 'marisol.sarmiento@example.com' },
    update: {},
    create: { email: 'marisol.sarmiento@example.com', username: 'marisol', passwordHash },
  })

  const cuevas = await prisma.user.upsert({
    where: { email: 'cuevas@example.com' },
    update: {},
    create: { email: 'cuevas@example.com', username: 'cuevas', passwordHash },
  })

  const viewer = await prisma.user.upsert({
    where: { email: 'viewer@example.com' },
    update: {},
    create: { email: 'viewer@example.com', username: 'viewer', passwordHash },
  })

  // Link roles
  await prisma.roleUser.upsert({
    where: { roleId_userId: { roleId: adminRole.id, userId: cecilia.id } },
    update: {},
    create: { roleId: adminRole.id, userId: cecilia.id },
  })
  await prisma.roleUser.upsert({
    where: { roleId_userId: { roleId: fieldManagerRole.id, userId: cecilia.id } },
    update: {},
    create: { roleId: fieldManagerRole.id, userId: cecilia.id },
  })

  await prisma.roleUser.upsert({
    where: { roleId_userId: { roleId: subcontractorRole.id, userId: hector.id } },
    update: {},
    create: { roleId: subcontractorRole.id, userId: hector.id },
  })
  await prisma.roleUser.upsert({
    where: { roleId_userId: { roleId: subcontractorRole.id, userId: marisol.id } },
    update: {},
    create: { roleId: subcontractorRole.id, userId: marisol.id },
  })
  await prisma.roleUser.upsert({
    where: { roleId_userId: { roleId: subcontractorRole.id, userId: cuevas.id } },
    update: {},
    create: { roleId: subcontractorRole.id, userId: cuevas.id },
  })

  await prisma.roleUser.upsert({
    where: { roleId_userId: { roleId: viewerRole.id, userId: viewer.id } },
    update: {},
    create: { roleId: viewerRole.id, userId: viewer.id },
  })
}