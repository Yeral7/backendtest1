import { Controller, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';
import { ProgressService } from './progress.service';

@Controller('projects')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'field manager')
export class ProgressController {
  constructor(private readonly svc: ProgressService) {}
}
