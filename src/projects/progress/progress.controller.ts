import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../../auth/auth.guard'
import { RolesGuard } from '../../auth/roles.guard'
import { Roles } from '../../auth/roles.decorator'
import { ProgressService } from './progress.service'
import { CreateProgressDto } from './dto'

@Controller('projects/:projectId/progress')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'field manager', 'subcontractor')
export class ProgressController {
  constructor(private readonly svc: ProgressService) {}

  @Post()
  async create(@Req() req: any, @Param('projectId') projectId: string, @Body() dto: CreateProgressDto) {
    return this.svc.create(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(projectId),
      {
        buildingId: dto.buildingId,
        elevationId: dto.elevationId,
        applicationId: dto.applicationId,
        productId: dto.productId,
        quantity: dto.quantity,
        unit: dto.unit,
        notes: dto.notes,
      },
    )
  }

  @Get()
  @Roles('admin', 'field manager')
  async list(
    @Req() req: any,
    @Param('projectId') projectId: string,
    @Query('buildingId') buildingId?: string,
    @Query('elevationId') elevationId?: string,
  ) {
    return this.svc.list(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(projectId),
      {
        buildingId: buildingId ? Number(buildingId) : undefined,
        elevationId: elevationId ? Number(elevationId) : undefined,
      },
    )
  }

  @Delete(':progressId')
  @Roles('admin', 'field manager')
  async delete(@Req() req: any, @Param('progressId') progressId: string) {
    return this.svc.delete(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(progressId),
    )
  }
}
