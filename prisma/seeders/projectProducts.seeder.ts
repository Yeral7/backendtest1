import type { PrismaClient } from '@prisma/client'

// Seeds ProjectProduct links for all products in the catalog except Caulk/Nails
// - Links to the sample project 'Novel River District'
// - qty is Decimal in schema; pass as string
export const seedProjectProducts = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  if (!project) return

  const all = await prisma.product.findMany({ orderBy: { id: 'asc' } })
  const products = all.filter((p) => !/caulk|nail/i.test(p.name))

  for (const prod of products) {
    await prisma.projectProduct.upsert({
      where: { projectId_productId: { projectId: project.id, productId: prod.id } },
      update: { qty: '0.000', unit: 'pieces' },
      create: { projectId: project.id, productId: prod.id, qty: '0.000', unit: 'pieces' },
    })
  }
}
