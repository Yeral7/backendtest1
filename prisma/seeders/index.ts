import type { PrismaClient } from '@prisma/client'
import { seedRoles } from './roles.seeder'
import { seedUsers } from './users.seeder'
import { seedApplications } from './applications.seeder'
import { seedProducts } from './products.seeder'
import { seedApplicationProducts } from './applicationProducts.seeder'
import { seedProjects } from './projects.seeder'
import { seedProjectUsers } from './projectUsers.seeder'
import { seedBuildings } from './buildings.seeder'
import { seedElevations } from './elevations.seeder'
import { seedBuildingAssignments } from './buildingAssignments.seeder'
import { seedElevationProgressReviews } from './elevationProgressReviews.seeder'
import { seedProjectProducts } from './projectProducts.seeder'
import { seedProjectApplications } from './projectApplications.seeder'

export type Seeder = (prisma: PrismaClient) => Promise<void>

export const seeders: Seeder[] = [
  seedRoles,
  seedUsers,
  seedApplications,
  seedProducts,
  seedApplicationProducts,
  seedProjects,
  seedProjectUsers,
  seedBuildings,
  seedElevations,
  seedProjectApplications,
  seedProjectProducts,
  seedBuildingAssignments,
  seedElevationProgressReviews,
]
