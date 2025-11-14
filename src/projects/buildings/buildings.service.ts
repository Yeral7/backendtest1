import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Service: Buildings
 *
 * Encapsulates building-level operations within a project.
 * Initially empty; logic will be gradually moved from ProjectsService.
 */
@Injectable()
export class BuildingsService {
  constructor(private readonly prisma: PrismaService) {}
}
