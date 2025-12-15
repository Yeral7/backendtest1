import { Module, forwardRef } from '@nestjs/common'
import { PrismaModule } from '../prisma/prisma.module'
import { AuthModule } from '../auth/auth.module'
import { FilesModule } from '../common/files/files.module'

import { ProjectsService } from './projects.service'
import { ProjectsController } from './projects.controller'

import { BuildingsService } from './buildings/buildings.service'
import { BuildingsController } from './buildings/buildings.controller'

import { ElevationsService } from './elevations/elevations.service'
import { ElevationsController } from './elevations/elevations.controller'

import { AssignmentsService } from './assignments/assignments.service'
import { AssignmentsController } from './assignments/assignments.controller'

import { ProgressService } from './progress/progress.service'
import { ProgressController } from './progress/progress.controller'

import { ReportsService } from './reports/reports.service'
import { ReportsController } from './reports/reports.controller'

import { WeeklyReviewsService } from './weekly-reviews/weekly-reviews.service'
import { WeeklyReviewsController } from './weekly-reviews/weekly-reviews.controller'

import { ProposalService } from './proposal/proposal.service'
import { ProposalController } from './proposal/proposal.controller'

import { ProjectFilesService } from './files/project-files.service'
import { ProjectFilesController } from './files/project-files.controller'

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
    ProposalService,
    ProjectFilesService,
  ],
  controllers: [
    ProjectsController,
    BuildingsController,
    ElevationsController,
    AssignmentsController,
    ProgressController,
    ReportsController,
    WeeklyReviewsController,
    ProposalController,
    ProjectFilesController,
  ],
})
export class ProjectsModule {}
