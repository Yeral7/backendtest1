import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Service: Elevations
 *
 * Encapsulates elevation-level operations.
 * Initially empty; logic will be gradually moved from ProjectsService.
 */
@Injectable()
export class ElevationsService {
  constructor(private readonly prisma: PrismaService) {}
}
