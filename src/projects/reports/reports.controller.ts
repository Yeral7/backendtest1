import { Controller, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';
import { ReportsService } from './reports.service';

@Controller('projects')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'field manager', 'subcontractor')
export class ReportsController {
  constructor(private readonly svc: ReportsService) {}
}
