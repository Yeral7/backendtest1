import type { PrismaClient } from '@prisma/client'

// Seeds a sample ProjectProduct (direct material on a project)
// - Uses project id=1 and product id=1
// - qty is Decimal in schema; pass as string
export const seedProjectProducts = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  if (!project) return

  const productNames = ['Lap Siding 8.25"', 'Soffit', 'Panel']
  for (const name of productNames) {
    const prod = await prisma.product.findFirst({ where: { name } })
    if (!prod) continue

    await prisma.projectProduct.upsert({
      where: { projectId_productId: { projectId: project.id, productId: prod.id } },
      update: { qty: '0.000', unit: 'pieces' },
      create: { projectId: project.id, productId: prod.id, qty: '0.000', unit: 'pieces' },
    })
  }
}
