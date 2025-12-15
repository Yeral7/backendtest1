import type { PrismaClient } from '@prisma/client'

// Seeds Builder companies for coordination
export const seedBuilders = async (prisma: PrismaClient) => {
  const builders = [
    { id: 1, name: 'Lennar' },
    { id: 2, name: 'Pulte Homes' },
    { id: 3, name: 'DR Horton' },
    { id: 4, name: 'Toll Brothers' },
  ]

  for (const builder of builders) {
    await prisma.builder.upsert({
      where: { id: builder.id },
      update: { name: builder.name },
      create: builder,
    })
  }
}
