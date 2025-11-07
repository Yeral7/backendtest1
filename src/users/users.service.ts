import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

export type SafeUser = {
  id: number;
  email: string;
  username: string;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // Create a user with a hashed password; never return passwordHash
  async create(params: { email: string; username: string; password: string; role?: any }): Promise<SafeUser> {
    const { email, username, password } = params;
    const passwordHash = await bcrypt.hash(password, 10);
    try {
      const user = await this.prisma.user.create({
        data: { email, username, passwordHash },
        select: { id: true, email: true, username: true, createdAt: true, updatedAt: true },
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
      select: { id: true, email: true, username: true, createdAt: true, updatedAt: true },
    })) as SafeUser[];
  }

  async findByRole(roleName: string): Promise<Array<{ id: number; username: string }>> {
    const users = await this.prisma.user.findMany({
      where: { roles: { some: { role: { name: roleName } } } },
      select: { id: true, username: true },
      orderBy: { id: 'asc' },
    });
    return users;
  }

  async findOne(id: number): Promise<SafeUser | null> {
    return (await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, username: true, createdAt: true, updatedAt: true },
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
      select: { id: true, email: true, username: true, createdAt: true, updatedAt: true, passwordHash: true },
    });
    return user as any;
  }

  async update(
    id: number,
    data: { email?: string; username?: string; password?: string; role?: any },
  ): Promise<SafeUser> {
    const { email, username } = data;
    let updateData: any = { email, username };
    if (data.password) {
      updateData.passwordHash = await bcrypt.hash(data.password, 10);
    }
    try {
      const user = await this.prisma.user.update({
        where: { id },
        data: updateData,
        select: { id: true, email: true, username: true, createdAt: true, updatedAt: true },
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
      select: { id: true, email: true, username: true, createdAt: true, updatedAt: true },
    });
    return user as SafeUser;
  }

  // Helper to fetch role names for a given user via join table
  async getRolesForUser(userId: number): Promise<string[]> {
    const rows = await this.prisma.roleUser.findMany({
      where: { userId },
      include: { role: { select: { name: true } } },
    });
    return rows.map((r) => r.role.name);
  }

  // Assign a role to a user by roleId or roleName; idempotent upsert into role_user
  async assignRole(params: { userId: number; roleId?: number; roleName?: string }) {
    const { userId, roleId, roleName } = params;

    // Validate user exists
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) {
      throw new Error('User not found');
    }

    // Resolve role by id or name
    let role = null as any;
    if (roleId) {
      role = await this.prisma.role.findUnique({ where: { id: roleId }, select: { id: true, name: true } });
    } else if (roleName) {
      role = await this.prisma.role.findUnique({ where: { name: roleName }, select: { id: true, name: true } });
    } else {
      throw new Error('Either roleId or roleName is required');
    }
    if (!role) {
      throw new Error('Role not found');
    }

    // Upsert pivot (composite PK prevents duplicates)
    await this.prisma.roleUser.upsert({
      where: { roleId_userId: { roleId: role.id, userId } },
      update: {},
      create: { roleId: role.id, userId },
    });

    // Return user with roles
    const roles = await this.getRolesForUser(userId);
    return { id: userId, roles };
  }

  async getMyAssignments(userId: number) {
    return this.prisma.building.findMany({
      where: { assignments: { some: { subcontractorId: userId } } },
      include: {
        project: { select: { id: true, name: true } },
        elevations: { select: { id: true, name: true, code: true } },
      },
      orderBy: { id: 'asc' },
    });
  }
}
