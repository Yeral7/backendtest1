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
import { seedMaterialsSpecsVariants } from './materials_specs_variants.seeder'
import { seedProductUses } from './productUses.seeder'
import { seedApplicationTemplates } from './applications_templates.seeder'
import { seedProjectScopeLinking } from './projectScopeLinking.seeder'

export type Seeder = (prisma: PrismaClient) => Promise<void>

export const seeders: Seeder[] = [
  seedRoles,
  seedUsers,
  // Catalog: types/specs/variants, then SKUs, then uses, then templates
  seedMaterialsSpecsVariants,
  seedProducts,
  seedProductUses,
  seedApplications,
  seedApplicationProducts,
  seedProjects,
  seedProjectUsers,
  seedBuildings,
  seedElevations,
  // Project scope linking: based on codes/names
  seedProjectApplications,
  seedProjectProducts,
  seedApplicationTemplates,
  seedProjectScopeLinking,
  seedBuildingAssignments,
  seedElevationProgressReviews,
]
