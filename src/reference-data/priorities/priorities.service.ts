import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PrioritiesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.priority.findMany({
      orderBy: { displayOrder: 'asc' },
    });
  }

  async findOne(id: number) {
    return this.prisma.priority.findUnique({
      where: { id },
    });
  }
}
