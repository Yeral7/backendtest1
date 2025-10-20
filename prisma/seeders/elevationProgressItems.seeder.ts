import type { PrismaClient } from '@prisma/client'

// Seeds a sample ElevationProgressItem
// - References the ElevationProgress id=1 and either an application or a product
export const seedElevationProgressItems = async (prisma: PrismaClient) => {
  const progress = await prisma.elevationProgress.findUnique({ where: { id: 1 } })
  if (!progress) return

  const application = await prisma.application.findUnique({ where: { id: 1 } })
  const product = await prisma.product.findUnique({ where: { id: 1 } })

  // Example with application reference
  await prisma.elevationProgressItem.upsert({
    where: { id: 1 },
    update: { quantity: '3', unit: 'bundle' },
    create: {
      progressId: progress.id,
      applicationId: application?.id ?? null,
      productId: null,
      quantity: '3',
      unit: 'bundle',
    },
  })

  // Example with product reference
  await prisma.elevationProgressItem.upsert({
    where: { id: 2 },
    update: { quantity: '12', unit: 'sheet' },
    create: {
      progressId: progress.id,
      applicationId: null,
      productId: product?.id ?? null,
      quantity: '12',
      unit: 'sheet',
    },
  })
}
