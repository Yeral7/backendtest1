import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../../auth/auth.guard'
import { RolesGuard } from '../../auth/roles.guard'
import { Roles } from '../../auth/roles.decorator'
import { ReportsService } from './reports.service'

@Controller('projects/:projectId/reports')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'field manager', 'subcontractor')
export class ReportsController {
  constructor(private readonly svc: ReportsService) {}

  @Get()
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

  @Get('review-queue')
  @Roles('admin', 'field manager')
  async reviewQueue(
    @Req() req: any,
    @Param('projectId') projectId: string,
    @Query('buildingId') buildingId?: string,
    @Query('elevationId') elevationId?: string,
    @Query('status') status?: string,
  ) {
    return this.svc.reviewQueue(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(projectId),
      {
        buildingId: buildingId ? Number(buildingId) : undefined,
        elevationId: elevationId ? Number(elevationId) : undefined,
        status,
      },
    )
  }

  @Post(':reportId/approve')
  @Roles('admin', 'field manager')
  async approve(
    @Req() req: any,
    @Param('reportId') reportId: string,
    @Body('reviewNotes') reviewNotes?: string,
  ) {
    return this.svc.approve(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(reportId),
      reviewNotes ?? null,
    )
  }

  @Post(':reportId/request-changes')
  @Roles('admin', 'field manager')
  async requestChanges(
    @Req() req: any,
    @Param('reportId') reportId: string,
    @Body('reviewNotes') reviewNotes: string,
  ) {
    return this.svc.requestChanges(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(reportId),
      reviewNotes,
    )
  }
}
