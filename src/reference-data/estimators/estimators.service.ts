import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class EstimatorsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.estimator.findMany({
      orderBy: { name: 'asc' },
      include: {
        user: {
          select: { id: true, username: true, email: true },
        },
      },
    });
  }

  async findOne(id: number) {
    return this.prisma.estimator.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, username: true, email: true },
        },
      },
    });
  }
}
