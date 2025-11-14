import { Module, forwardRef } from '@nestjs/common'
import { PrismaModule } from '../prisma/prisma.module'
import { AuthModule } from '../auth/auth.module'
import { ProjectsService } from './projects.service'
import { ProjectsController } from './projects.controller'
import { FilesModule } from '../common/files/files.module'
import { BuildingsController } from './buildings/buildings.controller'
import { BuildingsService } from './buildings/buildings.service'
import { ElevationsController } from './elevations/elevations.controller'
import { ElevationsService } from './elevations/elevations.service'
import { AssignmentsController } from './assignments/assignments.controller'
import { AssignmentsService } from './assignments/assignments.service'
import { ProgressController } from './progress/progress.controller'
import { ProgressService } from './progress/progress.service'
import { ReportsController } from './reports/reports.controller'
import { ReportsService } from './reports/reports.service'
import { WeeklyReviewsController } from './weekly-reviews/weekly-reviews.controller'
import { WeeklyReviewsService } from './weekly-reviews/weekly-reviews.service'
/**
 * Module: Projects
 *
 * Wires up ProjectsController, ProjectsService, and required dependencies (Prisma, Auth).
 * Provides CRUD and membership management for projects.
 */
@Module({
  imports: [PrismaModule, forwardRef(() => AuthModule), FilesModule],
  providers: [
    ProjectsService,
    BuildingsService,
    ElevationsService,
    AssignmentsService,
    ProgressService,
    ReportsService,
    WeeklyReviewsService,
  ],
  controllers: [
    ProjectsController,
    BuildingsController,
    ElevationsController,
    AssignmentsController,
    ProgressController,
    ReportsController,
    WeeklyReviewsController,
  ],
})
export class ProjectsModule {}
