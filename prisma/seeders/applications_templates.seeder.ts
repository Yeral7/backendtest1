import type { PrismaClient } from '@prisma/client'

// Seeds application templates with codes (e.g., BOX1, BB1) and their lines
// Uses ProductUse and Product SKUs from other seeders
export const seedApplicationTemplates = async (prisma: PrismaClient) => {
  // Helper lookups
  const useId = async (name: string) => (await prisma.productUse.findUnique({ where: { name } }))?.id
  const productId = async (name: string) => (await prisma.product.findFirst({ where: { name } }))?.id

  // Ensure apps with codes
  const ensureApp = async (code: string, name: string, applicationType: bigint) => {
    const existing = await prisma.application.findFirst({ where: { code } as any })
    if (!existing) {
      await prisma.application.create({ data: { code, name, applicationType } as any })
    }
    return prisma.application.findFirst({ where: { code } as any })
  }

  // BOX1: Boxing (Linear)
  const appBOX1 = await ensureApp('BOX1', 'Boxing', BigInt(2))
  if (appBOX1) {
    const lines = [
      { use: 'Frieze Board', prod: 'Trim Board 5/4x6x12 Smooth / Arctic White', qty: '1.000', order: 1 },
      { use: 'Fascia', prod: 'Trim Board 5/4x6x12 Smooth / Arctic White', qty: '1.000', order: 2 },
      { use: 'Soffit', prod: 'Soffit 16x12 Vented / Arctic White', qty: '1.000', order: 3 },
    ]
    for (const l of lines) {
      const pu = await useId(l.use)
      const pid = await productId(l.prod)
      if (!pid) continue
      const exists = await prisma.applicationProduct.findFirst({
        where: { applicationId: appBOX1.id, productUseId: pu ?? undefined },
      })
      if (!exists) {
        await prisma.applicationProduct.create({
          data: {
            applicationId: appBOX1.id,
            productId: pid,
            productUseId: pu ?? null,
            qtyPerUnit: l.qty as any,
            displayOrder: l.order,
          },
        })
      }
    }
  }

  // BB1: Board & Batten (Area)
  const appBB1 = await ensureApp('BB1', 'Board & Batten', BigInt(1))
  if (appBB1) {
    const lines = [
      { use: 'Panel', prod: 'Panel 4x10 Smooth / Arctic White', qty: '2.500', order: 1 },
      { use: 'Batten Strip', prod: 'Trim Board 5/4x6x12 Smooth / Arctic White', qty: '9.000', order: 2 },
    ]
    for (const l of lines) {
      const pu = await useId(l.use)
      const pid = await productId(l.prod)
      if (!pid) continue
      const exists = await prisma.applicationProduct.findFirst({
        where: { applicationId: appBB1.id, productUseId: pu ?? undefined },
      })
      if (!exists) {
        await prisma.applicationProduct.create({
          data: {
            applicationId: appBB1.id,
            productId: pid,
            productUseId: pu ?? null,
            qtyPerUnit: l.qty as any,
            displayOrder: l.order,
          },
        })
      }
    }
  }
}
