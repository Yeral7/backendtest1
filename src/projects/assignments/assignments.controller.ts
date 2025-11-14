import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';
import { AssignmentsService } from './assignments.service';
import { AssignmentDto } from '../dto/assignment.dto';

@Controller('projects')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'field manager')
export class AssignmentsController {
  constructor(private readonly svc: AssignmentsService) {}

  /** List assignments for a project. */
  @Get(':id/assignments')
  async listAssignments(@Req() req: any, @Param('id') id: string) {
    return this.svc.listAssignments(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
    )
  }

  /** Assign a subcontractor to a building. */
  @Post(':id/assignments')
  async assign(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: AssignmentDto,
  ) {
    return this.svc.assignSubcontractor(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      Number(dto.buildingId),
      Number(dto.subcontractorId),
    )
  }

  /** Unassign a subcontractor from a building. */
  @Delete(':id/assignments')
  async unassign(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: AssignmentDto,
  ) {
    return this.svc.unassignSubcontractor(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      Number(dto.buildingId),
      Number(dto.subcontractorId),
    )
  }
}
