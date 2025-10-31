import type { PrismaClient } from '@prisma/client'

// Seeds ProductUse rows for recipe lines (Frieze, Fascia, Batten, Soffit, Panel)
export const seedProductUses = async (prisma: PrismaClient) => {
  const names = ['Frieze Board', 'Fascia', 'Batten Strip', 'Soffit', 'Panel']
  for (const name of names) {
    await prisma.productUse.upsert({ where: { name }, update: {}, create: { name } })
  }
}
