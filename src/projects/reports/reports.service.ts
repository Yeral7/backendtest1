import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Service: Reports
 *
 * Encapsulates daily reports, approvals, and review queue.
 * Initially empty; logic will be gradually moved from ProjectsService.
 */
@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}
}
