import { Body, Controller, Get, Post, Query, Param, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../auth/auth.guard';
import { RolesGuard } from '../../auth/roles.guard';
import { Roles } from '../../auth/roles.decorator';
import { WeeklyReviewsService } from './weekly-reviews.service';

@Controller('projects')
@UseGuards(AuthGuard, RolesGuard)
@Roles('field manager')
export class WeeklyReviewsController {
  constructor(private readonly svc: WeeklyReviewsService) {}

  /** GET /projects/:id/weekly-reviews - weekly reviews for a project and weekStart. */
  @Get(':id/weekly-reviews')
  async getWeeklyReviews(
    @Req() req: any,
    @Param('id') id: string,
    @Query('weekStart') weekStart: string,
  ) {
    return this.svc.getWeeklyReviews(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      weekStart,
    )
  }

  /** POST /projects/:id/weekly-reviews - upsert a weekly review for an elevation. */
  @Post(':id/weekly-reviews')
  async upsertWeeklyReview(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: { elevationId: number; weekStart: string; percentComplete: number; notes?: string },
  ) {
    return this.svc.upsertWeeklyReview(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      Number(dto.elevationId),
      dto.weekStart,
      Number(dto.percentComplete),
      dto.notes ?? null,
    )
  }
}
