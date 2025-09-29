import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }
    const req = context.switchToHttp().getRequest();
    const user = req.user;
    if (!user || !user.sub) return false;
    // Load roles from DB each request to reflect latest permissions
    const rows = await this.prisma.roleUser.findMany({
      where: { userId: Number(user.sub) },
      include: { role: { select: { name: true } } },
    });
    const roleNames: string[] = rows.map((r: any) => r.role.name);
    // Cache for the lifetime of this request
    req.user.roles = roleNames;
    return requiredRoles.some((r) => roleNames.includes(r));
  }
}
