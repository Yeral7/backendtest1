import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface CreateBuilderContactDto {
  name: string;
  title?: string;
  phone?: string;
  email?: string;
  phoneNumbers?: any; // JSONB for multiple phones
}

export interface UpdateBuilderContactDto {
  name?: string;
  title?: string;
  phone?: string;
  email?: string;
  phoneNumbers?: any;
}

@Injectable()
export class BuilderContactsService {
  constructor(private prisma: PrismaService) {}

  async findByBuilder(builderId: number) {
    // Verify builder exists
    const builder = await this.prisma.builder.findUnique({
      where: { id: builderId },
    });
    if (!builder) {
      throw new NotFoundException(`Builder with ID ${builderId} not found`);
    }

    return this.prisma.builderContact.findMany({
      where: { builderId },
      include: {
        phones: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const contact = await this.prisma.builderContact.findUnique({
      where: { id },
      include: {
        phones: true,
        builder: {
          select: { id: true, name: true },
        },
      },
    });
    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }
    return contact;
  }

  async create(builderId: number, data: CreateBuilderContactDto) {
    // Verify builder exists
    const builder = await this.prisma.builder.findUnique({
      where: { id: builderId },
    });
    if (!builder) {
      throw new NotFoundException(`Builder with ID ${builderId} not found`);
    }

    return this.prisma.builderContact.create({
      data: {
        builderId,
        name: data.name,
        title: data.title,
        phone: data.phone,
        email: data.email,
        phoneNumbers: data.phoneNumbers,
      },
      include: {
        phones: true,
      },
    });
  }

  async update(id: number, data: UpdateBuilderContactDto) {
    // Verify contact exists
    const contact = await this.prisma.builderContact.findUnique({
      where: { id },
    });
    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }

    return this.prisma.builderContact.update({
      where: { id },
      data,
      include: {
        phones: true,
      },
    });
  }

  async delete(id: number) {
    // Verify contact exists
    const contact = await this.prisma.builderContact.findUnique({
      where: { id },
    });
    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }

    return this.prisma.builderContact.delete({
      where: { id },
    });
  }
}
