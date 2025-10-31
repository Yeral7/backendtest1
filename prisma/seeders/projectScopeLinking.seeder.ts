import type { PrismaClient } from '@prisma/client'

// Seeds project scope links for applications (by code) and direct products
// Links to Novel River District project
export const seedProjectScopeLinking = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  if (!project) return

  // Helper: upsert ProjectApplication by code
  const linkAppByCode = async (code: string) => {
    const app = await prisma.application.findFirst({ where: { code } as any })
    if (!app) return
    await prisma.projectApplication.upsert({
      where: { projectId_applicationId: { projectId: project.id, applicationId: app.id } },
      update: { qty: '0.000', unit: 'pieces' },
      create: { projectId: project.id, applicationId: app.id, qty: '0.000', unit: 'pieces' },
    })
  }

  // Helper: upsert ProjectProduct by product name
  const linkProductByName = async (name: string) => {
    const p = await prisma.product.findFirst({ where: { name } })
    if (!p) return
    await prisma.projectProduct.upsert({
      where: { projectId_productId: { projectId: project.id, productId: p.id } },
      update: { qty: '0.000', unit: 'pieces' },
      create: { projectId: project.id, productId: p.id, qty: '0.000', unit: 'pieces' },
    })
  }

  await linkAppByCode('BOX1')
  await linkAppByCode('BB1')

  await linkProductByName('Flat Tabs (Box)')
  await linkProductByName('Caulk (Tube)')
}
