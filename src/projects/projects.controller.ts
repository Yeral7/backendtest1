import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { Roles } from '../auth/roles.decorator'
import { RolesGuard } from '../auth/roles.guard'
import { CreateProjectDto } from './dto/create-project.dto'
import { UpdateProjectDto } from './dto/update-project.dto'
import { ProjectsService } from './projects.service'
import { ProjectUsersDto } from './dto/project-users.dto'

@Controller('projects')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'field manager')
/** Handles project HTTP endpoints and forwards work to the service layer. */
export class ProjectsController {
  constructor(private readonly svc: ProjectsService) {}

  /** Create a project for the current user. */
  @Post()
  async create(@Req() req: any, @Body() dto: CreateProjectDto) {
    return this.svc.create({ id: Number(req.user.sub), roles: req.user.roles ?? [] }, dto)
  }

  /** List projects the current user can access. */
  @Get()
  async list(@Req() req: any) {
    return this.svc.list({ id: Number(req.user.sub), roles: req.user.roles ?? [] })
  }

  /** Retrieve a single project by ID. */
  @Get(':id')
  async get(@Req() req: any, @Param('id') id: string) {
    return this.svc.get({ id: Number(req.user.sub), roles: req.user.roles ?? [] }, Number(id))
  }

  /** Read project scope: applications and products configured for the project. */
  @Roles('admin', 'field manager', 'subcontractor')
  @Get(':id/scope')
  async getScope(@Req() req: any, @Param('id') id: string) {
    return this.svc.getScope(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
    )
  }

  /** Return project site structure: buildings with elevations. */
  @Get(':id/structure')
  async getStructure(@Req() req: any, @Param('id') id: string) {
    return this.svc.getStructure({ id: Number(req.user.sub), roles: req.user.roles ?? [] }, Number(id))
  }

  /** Update project details. */
  @Put(':id')
  async update(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateProjectDto) {
    return this.svc.update({ id: Number(req.user.sub), roles: req.user.roles ?? [] }, Number(id), dto)
  }

  /** Soft delete a project. */
  @Delete(':id')
  async remove(@Req() req: any, @Param('id') id: string) {
    return this.svc.softDelete({ id: Number(req.user.sub), roles: req.user.roles ?? [] }, Number(id))
  }

  /** Assign multiple users to a project. */
  @Post(':id/users')
  async assignUsers(@Req() req: any, @Param('id') id: string, @Body() dto: ProjectUsersDto) {
    await this.svc.assignUsers(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      dto.users,
    )
    return { success: true }
  }

  /** Remove users from a project. */
  @Delete(':id/users')
  async unassignUsers(@Req() req: any, @Param('id') id: string, @Body() dto: ProjectUsersDto) {
    await this.svc.unassignUsers(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      dto.users,
    )
    return { success: true }
  }
}