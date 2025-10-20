import type { PrismaClient } from '@prisma/client'

// Seeds a sample ProjectApplication (bundle line using an application)
// - Uses project id=1 and application id=1
// - qty is Decimal in schema; pass as string
export const seedProjectApplications = async (prisma: PrismaClient) => {
  const project = await prisma.project.findFirst({ where: { name: 'Novel River District' } })
  if (!project) return

  const appNames = ['Lap Siding 8.25" Install', 'Soffit Install', 'Panel Install']
  for (const name of appNames) {
    const app = await prisma.application.findFirst({ where: { name } })
    if (!app) continue
    await prisma.projectApplication.upsert({
      where: { projectId_applicationId: { projectId: project.id, applicationId: app.id } },
      update: { qty: '0.000', unit: 'pieces' },
      create: { projectId: project.id, applicationId: app.id, qty: '0.000', unit: 'pieces' },
    })
  }
}
