import { Body, Controller, Delete, Param, Patch, Post, Req, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../../auth/auth.guard'
import { Roles } from '../../auth/roles.decorator'
import { RolesGuard } from '../../auth/roles.guard'
import { BuildingsService } from './buildings.service'
import { CreateBuildingDto, UpdateBuildingDto } from './dto'

@Controller('projects/:projectId/buildings')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'field manager')
export class BuildingsController {
  constructor(private readonly svc: BuildingsService) {}

  @Post()
  async create(@Req() req: any, @Param('projectId') projectId: string, @Body() dto: CreateBuildingDto) {
    return this.svc.create(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(projectId),
      { name: dto.name },
    )
  }

  @Patch(':buildingId')
  async update(@Req() req: any, @Param('buildingId') buildingId: string, @Body() dto: UpdateBuildingDto) {
    return this.svc.update(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(buildingId),
      { name: dto.name },
    )
  }

  @Delete(':buildingId')
  async delete(@Req() req: any, @Param('buildingId') buildingId: string) {
    return this.svc.delete(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(buildingId),
    )
  }
}