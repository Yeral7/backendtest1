import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role as PrismaRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

export type SafeUser = {
  id: number;
  email: string;
  username: string;
  role: 'user' | 'admin';
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // Create a user with a hashed password; never return passwordHash
  async create(params: { email: string; username: string; password: string; role?: 'user' | 'admin' }): Promise<SafeUser> {
    const { email, username, password, role } = params;
    const passwordHash = await bcrypt.hash(password, 10);
    try {
      const user = await this.prisma.user.create({
        data: { email, username, passwordHash, role: (role ?? 'user') as PrismaRole },
        select: { id: true, email: true, username: true, role: true, createdAt: true, updatedAt: true },
      });
      return user as SafeUser;
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Email already in use');
      }
      throw e;
    }
  }

  async findAll(): Promise<SafeUser[]> {
    return (await this.prisma.user.findMany({
      orderBy: { id: 'asc' },
      select: { id: true, email: true, username: true, role: true, createdAt: true, updatedAt: true },
    })) as SafeUser[];
  }

  async findOne(id: number): Promise<SafeUser | null> {
    return (await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, username: true, role: true, createdAt: true, updatedAt: true },
    })) as SafeUser | null;
  }

  // Includes passwordHash for auth flows only
  async findByEmailWithPassword(email: string): Promise<
    | (SafeUser & {
        passwordHash: string;
      })
    | null
  > {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, username: true, role: true, createdAt: true, updatedAt: true, passwordHash: true },
    });
    return user as any;
  }

  async update(
    id: number,
    data: { email?: string; username?: string; password?: string; role?: 'user' | 'admin' },
  ): Promise<SafeUser> {
    const { email, username, role } = data;
    let updateData: any = { email, username };
    if (role) {
      updateData.role = role as PrismaRole;
    }
    if (data.password) {
      updateData.passwordHash = await bcrypt.hash(data.password, 10);
    }
    try {
      const user = await this.prisma.user.update({
        where: { id },
        data: updateData,
        select: { id: true, email: true, username: true, role: true, createdAt: true, updatedAt: true },
      });
      return user as SafeUser;
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Email already in use');
      }
      throw e;
    }
  }

  async remove(id: number): Promise<SafeUser> {
    const user = await this.prisma.user.delete({
      where: { id },
      select: { id: true, email: true, username: true, role: true, createdAt: true, updatedAt: true },
    });
    return user as SafeUser;
  }
}
