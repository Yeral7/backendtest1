import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Service: Progress
 *
 * Encapsulates daily progress / elevationProgress operations.
 * Initially empty; logic will be gradually moved from ProjectsService.
 */
@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}
}
