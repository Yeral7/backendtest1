import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
  Query,
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AssignRoleDto } from './dto/assign-role.dto';

// Exposes user-related endpoints.
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // Registration endpoint (requires authentication)
  @UseGuards(AuthGuard)
  @Post()
  async create(@Body() dto: CreateUserDto) {
    return this.usersService.create({
      email: dto.email,
      username: dto.username,
      password: dto.password,
    });
  }

  // List users (requires authentication). Supports role filter: /users?role=subcontractor
  @UseGuards(AuthGuard)
  @Get()
  async findAll(@Query('role') role?: string) {
    if (role) return this.usersService.findByRole(role);
    return this.usersService.findAll();
  }

  // GET /api/v1/users/profile
  // Requires a valid Bearer token; returns username and email from the token payload.
  @UseGuards(AuthGuard)
  @Get('profile')
  getProfile(@Req() req: any) {
    const { username, email, roles } = req.user || {};
    // Keep backward-compatible single role for older clients
    const role = Array.isArray(roles) && roles.length > 0 ? roles[0] : undefined;
    return { username, email, role, roles };
  }

  // GET /api/v1/users/me/assignments
  // Buildings and elevations where the current user is assigned as subcontractor
  @UseGuards(AuthGuard)
  @Get('me/assignments')
  async getMyAssignments(@Req() req: any) {
    return this.usersService.getMyAssignments(Number(req.user.sub));
  }

  // Get by id
  @UseGuards(AuthGuard)
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(Number(id));
  }

  // Update user; non-admins cannot change roles
  @UseGuards(AuthGuard)
  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(Number(id), dto as any);
  }

  // Delete user (admin only)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.usersService.remove(Number(id));
  }

  // Assign a role to a user (admin only)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('admin')
  @Post(':id/assign-role')
  async assignRole(@Param('id') id: string, @Body() dto: AssignRoleDto) {
    return this.usersService.assignRole({
      userId: Number(id),
      roleId: dto.roleId,
      roleName: dto.roleName,
    });
  }
}
