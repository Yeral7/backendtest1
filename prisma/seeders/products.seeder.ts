import type { PrismaClient } from '@prisma/client'

// Seeds a minimal product catalog
// - One product with each relevant field so you can duplicate/modify
export const seedProducts = async (prisma: PrismaClient) => {
  const ensureProductByName = async (name: string, uom?: string, notes?: string) => {
    const existing = await prisma.product.findFirst({ where: { name } })
    if (!existing) {
      await prisma.product.create({ data: { name, uom, notes } })
    }
  }

  await ensureProductByName('Lap Siding 8.25"', 'pieces', 'fiber cement lap')
  await ensureProductByName('Soffit', 'pieces', 'solid/vented')
  await ensureProductByName('Panel', 'pieces', '4×8 / 4×10')
}
