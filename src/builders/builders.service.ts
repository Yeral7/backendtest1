import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BuildersService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.builder.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { projects: true, contacts: true },
        },
      },
    });
  }

  async findOne(id: number) {
    return this.prisma.builder.findUnique({
      where: { id },
      include: {
        contacts: true,
        projects: {
          select: {
            id: true,
            name: true,
            lifecycleStage: true,
          },
        },
      },
    });
  }

  async create(data: { name: string }) {
    return this.prisma.builder.create({
      data: { name: data.name },
    });
  }

  async update(id: number, data: { name?: string }) {
    return this.prisma.builder.update({
      where: { id },
      data,
    });
  }

  async delete(id: number) {
    return this.prisma.builder.delete({
      where: { id },
    });
  }
}
