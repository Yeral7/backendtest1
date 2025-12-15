import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class StatusesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.status.findMany({
      orderBy: { label: 'asc' },
    });
  }

  async findOne(id: number) {
    return this.prisma.status.findUnique({
      where: { id },
    });
  }
}
