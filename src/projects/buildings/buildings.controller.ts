import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common'
import { AuthGuard } from '../../auth/auth.guard'
import { Roles } from '../../auth/roles.decorator'
import { RolesGuard } from '../../auth/roles.guard'
import { ProjectsService } from '../projects.service'
import { CreateBuildingDto } from '../dto/create-building.dto'



@Controller('projects/:projectId/buildings')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'field manager')
/** Handles project HTTP endpoints and forwards work to the service layer. */
export class BuildingsController {
  constructor(private readonly svc: ProjectsService) {}
  /** Create a building in the project. */
  @Post()
  async createBuilding(
    @Req() req: any,
    @Param(':projectId') id: string,
    @Body() dto: CreateBuildingDto,
  ) {
    return this.svc.createBuilding(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      { name: dto.name },
    )
  }
}