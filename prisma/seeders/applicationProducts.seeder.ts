import type { PrismaClient } from '@prisma/client'

// Seeds the ApplicationProduct "recipe" linking an application to a product
// - Uses the application/product created by other seeders (id=1 each)
// - qtyPerUnit is Decimal in schema, pass as string for safety
export const seedApplicationProducts = async (prisma: PrismaClient) => {
  const pairs: Array<{ appName: string; prodName: string }> = [
    { appName: 'Lap Siding 8.25" Install', prodName: 'Lap Siding 8.25"' },
    { appName: 'Soffit Install', prodName: 'Soffit' },
    { appName: 'Panel Install', prodName: 'Panel' },
  ]

  for (const p of pairs) {
    const app = await prisma.application.findFirst({ where: { name: p.appName } })
    const prod = await prisma.product.findFirst({ where: { name: p.prodName } })
    if (!app || !prod) continue
    // Schema unique is (applicationId, productUseId), not (applicationId, productId).
    // To keep idempotency without changing schema, find by fields and update or create.
    const existing = await prisma.applicationProduct.findFirst({
      where: {
        applicationId: app.id,
        productId: prod.id,
        productUseId: null,
      },
    })
    if (existing) {
      await prisma.applicationProduct.update({
        where: { id: existing.id },
        data: { qtyPerUnit: '1.000' },
      })
    } else {
      await prisma.applicationProduct.create({
        data: { applicationId: app.id, productId: prod.id, productUseId: null, qtyPerUnit: '1.000' },
      })
    }
  }
}
