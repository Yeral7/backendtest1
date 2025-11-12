import { Module, forwardRef } from '@nestjs/common'
import { PrismaModule } from '../prisma/prisma.module'
import { AuthModule } from '../auth/auth.module'
import { ProjectsService } from './projects.service'
import { ProjectsController } from './projects.controller'
import { FilesModule } from '../common/files/files.module'
import { BuildingsController } from './buildings/buildings.controller'
/**
 * Module: Projects
 *
 * Wires up ProjectsController, ProjectsService, and required dependencies (Prisma, Auth).
 * Provides CRUD and membership management for projects.
 */
@Module({
  imports: [PrismaModule, forwardRef(() => AuthModule), FilesModule],
  providers: [ProjectsService],
  controllers: [ProjectsController, BuildingsController],
})
export class ProjectsModule {}
