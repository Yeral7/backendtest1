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
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '../auth/role.enum';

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

  // List users (requires authentication)
  @UseGuards(AuthGuard)
  @Get()
  async findAll() {
    return this.usersService.findAll();
  }

  // GET /api/v1/users/profile
  // Requires a valid Bearer token; returns username and email from the token payload.
  @UseGuards(AuthGuard)
  @Get('profile')
  getProfile(@Req() req: any) {
    const { username, email, role } = req.user || {};
    return { username, email, role };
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
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto, @Req() req: any) {
    if (dto.role && req.user?.role !== Role.admin) {
      throw new ForbiddenException('Only admins can change roles');
    }
    return this.usersService.update(Number(id), dto as any);
  }

  // Delete user (admin only)
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(Role.admin)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.usersService.remove(Number(id));
  }
}
