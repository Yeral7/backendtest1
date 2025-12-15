import type { PrismaClient } from '@prisma/client'
import { seedRoles } from './roles.seeder'
import { seedUsers } from './users.seeder'
import { seedApplications } from './applications.seeder'
import { seedProducts } from './products.seeder'
import { seedApplicationProducts } from './applicationProducts.seeder'
import { seedBuilders } from './builders.seeder'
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
import { seedNoteConfig } from './noteConfig.seeder'
import { seedEquipmentCoordination } from './equipmentCoordination.seeder'

export type Seeder = (prisma: PrismaClient) => Promise<void>

export const seeders: Seeder[] = [
  seedRoles,
  seedUsers,
  // Note configuration (categories and types)
  seedNoteConfig,
  // Catalog: types/specs/variants, then SKUs, then uses, then templates
  seedMaterialsSpecsVariants,
  seedProducts,
  seedProductUses,
  seedApplications,
  seedApplicationProducts,
  // Coordination: builders before projects
  seedBuilders,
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
  seedEquipmentCoordination,
]
