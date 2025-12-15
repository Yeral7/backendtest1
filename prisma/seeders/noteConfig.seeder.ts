import { PrismaClient } from '@prisma/client'

/**
 * Seeds default note categories and note types.
 * Categories group related note types for organization.
 */
export async function seedNoteConfig(prisma: PrismaClient) {
  // Create single category for Coordination
  const coordination = await prisma.noteCategory.upsert({
    where: { name: 'COORDINATION' },
    update: {},
    create: {
      name: 'COORDINATION',
      description: 'Coordination and scheduling notes',
      sortOrder: 1,
    },
  })

  // Create note types for Coordination
  await Promise.all([
    prisma.noteTypeConfig.upsert({
      where: { name: 'GENERAL' },
      update: {},
      create: {
        name: 'GENERAL',
        label: 'General',
        color: 'slate',
        sortOrder: 1,
        categoryId: coordination.id,
      },
    }),
    prisma.noteTypeConfig.upsert({
      where: { name: 'UPDATE' },
      update: {},
      create: {
        name: 'UPDATE',
        label: 'Update',
        color: 'blue',
        sortOrder: 2,
        categoryId: coordination.id,
      },
    }),
    prisma.noteTypeConfig.upsert({
      where: { name: 'SCHEDULE' },
      update: {},
      create: {
        name: 'SCHEDULE',
        label: 'Schedule',
        color: 'cyan',
        sortOrder: 3,
        categoryId: coordination.id,
      },
    }),
    prisma.noteTypeConfig.upsert({
      where: { name: 'DELAY' },
      update: {},
      create: {
        name: 'DELAY',
        label: 'Delay',
        color: 'orange',
        sortOrder: 4,
        categoryId: coordination.id,
      },
    }),
    prisma.noteTypeConfig.upsert({
      where: { name: 'MATERIAL' },
      update: {},
      create: {
        name: 'MATERIAL',
        label: 'Material',
        color: 'teal',
        sortOrder: 5,
        categoryId: coordination.id,
      },
    }),
    prisma.noteTypeConfig.upsert({
      where: { name: 'ISSUE' },
      update: {},
      create: {
        name: 'ISSUE',
        label: 'Issue',
        color: 'rose',
        sortOrder: 6,
        categoryId: coordination.id,
      },
    }),
  ])

  console.log('Note categories and types seeded')
}
