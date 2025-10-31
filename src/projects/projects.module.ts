import { Module, forwardRef } from '@nestjs/common'
import { PrismaModule } from '../prisma/prisma.module'
import { AuthModule } from '../auth/auth.module'
import { ProjectsService } from './projects.service'
import { ProjectsController } from './projects.controller'

/**
 * Module: Projects
 *
 * Wires up ProjectsController, ProjectsService, and required dependencies (Prisma, Auth).
 * Provides CRUD and membership management for projects.
 */
@Module({
  imports: [PrismaModule, forwardRef(() => AuthModule)],
  providers: [ProjectsService],
  controllers: [ProjectsController],
})
export class ProjectsModule {}
