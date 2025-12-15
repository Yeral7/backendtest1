import type { PrismaClient } from '@prisma/client'

// Seeds Projects with coordination fields for dashboard testing
export const seedProjects = async (prisma: PrismaClient) => {
  // Look up users for coordinator/field manager assignments
  const eduardo = await prisma.user.findUnique({ where: { email: 'eduardo@example.com' } })
  const bryan = await prisma.user.findUnique({ where: { email: 'bryan@example.com' } })

  const projects = [
    {
      id: 1,
      name: 'Alta 10th',
      description: 'Multi-family residential complex',
      exactLocation: '5321 Chin Page Rd, Durham NC',
      lifecycleStage: 'ONGOING' as const,
      projectType: 'COLORPLUS' as const,
      builderId: 1, // Lennar
      coordinatorId: eduardo?.id,
      fieldManagerId: bryan?.id,
      startDate: new Date('2024-09-15'),
      estCompletionDate: new Date('2025-03-15'),
      crewSize: 8,
      squares: 450.5,
      contractValue: 125000,
    },
    {
      id: 2,
      name: 'Eastside Plaza',
      description: 'Commercial retail development',
      exactLocation: '1240 Market Street, Raleigh NC',
      lifecycleStage: 'ONGOING' as const,
      projectType: 'PRIMED' as const,
      builderId: 2, // Pulte
      coordinatorId: eduardo?.id,
      fieldManagerId: bryan?.id,
      startDate: new Date('2024-10-01'),
      estCompletionDate: new Date('2025-04-01'),
      crewSize: 6,
      squares: 320.0,
      contractValue: 95000,
    },
    {
      id: 3,
      name: 'Downtown Lofts',
      description: 'Urban loft conversion',
      exactLocation: '890 Broadway Ave, Charlotte NC',
      lifecycleStage: 'ESTIMATION' as const,
      projectType: 'PRIMED' as const,
      builderId: 3, // DR Horton
      coordinatorId: eduardo?.id,
      startDate: null,
      estCompletionDate: null,
      crewSize: null,
      squares: 280.0,
      contractValue: 78000,
    },
    {
      id: 4,
      name: 'Riverside Complex',
      description: 'Waterfront residential community',
      exactLocation: '456 River Road, Wilmington NC',
      lifecycleStage: 'ONGOING' as const,
      projectType: 'COLORPLUS' as const,
      builderId: 1, // Lennar
      coordinatorId: eduardo?.id,
      fieldManagerId: bryan?.id,
      startDate: new Date('2024-08-01'),
      estCompletionDate: new Date('2025-02-01'),
      crewSize: 10,
      squares: 580.0,
      contractValue: 165000,
    },
    {
      id: 5,
      name: 'Tech Center',
      description: 'Office park development',
      exactLocation: '2200 Innovation Dr, RTP NC',
      lifecycleStage: 'AWARDED' as const,
      projectType: 'COLORPLUS' as const,
      builderId: 4, // Toll Brothers
      coordinatorId: eduardo?.id,
      startDate: new Date('2025-01-15'),
      estCompletionDate: new Date('2025-07-15'),
      crewSize: 12,
      squares: 720.0,
      contractValue: 210000,
    },
    {
      id: 6,
      name: 'Sunset Gardens',
      description: 'Senior living community',
      exactLocation: '789 Sunset Blvd, Greensboro NC',
      lifecycleStage: 'ESTIMATION' as const,
      projectType: 'PRIMED' as const,
      builderId: 2, // Pulte
      coordinatorId: eduardo?.id,
      startDate: null,
      estCompletionDate: null,
      crewSize: null,
      squares: 400.0,
      contractValue: 115000,
    },
  ]

  for (const project of projects) {
    await prisma.project.upsert({
      where: { id: project.id },
      update: project,
      create: project,
    })
  }
}
