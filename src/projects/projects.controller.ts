import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard'
import { Roles } from '../auth/roles.decorator'
import { RolesGuard } from '../auth/roles.guard'
import { CreateProjectDto } from './dto/create-project.dto'
import { UpdateProjectDto } from './dto/update-project.dto'
import { ProjectsService } from './projects.service'
import { ProjectUsersDto } from './dto/project-users.dto'
import { CreateBuildingDto } from './dto/create-building.dto'
import { UpdateBuildingDto } from './dto/update-building.dto'
import { CreateElevationDto } from './dto/create-elevation.dto'
import { UpdateElevationDto } from './dto/update-elevation.dto'
import { AssignmentDto } from './dto/assignment.dto'
import { CreateProgressDto } from './dto/create-progress.dto'
import { FileInterceptor } from '@nestjs/platform-express'
import { Express } from 'express'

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

  // Buildings (within project)

  /** Return project site structure: buildings with elevations. */
  @Get(':id/structure')
  async getStructure(@Req() req: any, @Param('id') id: string) {
    return this.svc.getStructure({ id: Number(req.user.sub), roles: req.user.roles ?? [] }, Number(id))
  }

  /** Create a building in the project. */
  @Post(':id/buildings')
  async createBuilding(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: CreateBuildingDto,
  ) {
    return this.svc.createBuilding(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      { name: dto.name },
    )
  }

  /** Update a building (name). */
  @Patch(':id/buildings/:buildingId')
  async updateBuilding(
    @Req() req: any,
    @Param('id') id: string,
    @Param('buildingId') buildingId: string,
    @Body() dto: UpdateBuildingDto,
  ) {
    // id is used for access check inside service
    return this.svc.updateBuilding(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(buildingId),
      { name: dto.name },
    )
  }

  /** Delete a building. */
  @Delete(':id/buildings/:buildingId')
  async deleteBuilding(
    @Req() req: any,
    @Param('id') id: string,
    @Param('buildingId') buildingId: string,
  ) {
    return this.svc.deleteBuilding(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(buildingId),
    )
  }

  // Elevations

  /** Create an elevation for a building. */
  @Post(':id/buildings/:buildingId/elevations')
  async createElevation(
    @Req() req: any,
    @Param('id') id: string,
    @Param('buildingId') buildingId: string,
    @Body() dto: CreateElevationDto,
  ) {
    return this.svc.createElevation(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(buildingId),
      { name: dto.name, code: dto.code },
    )
  }

  /** Update an elevation. */
  @Patch(':id/elevations/:elevationId')
  async updateElevation(
    @Req() req: any,
    @Param('id') id: string,
    @Param('elevationId') elevationId: string,
    @Body() dto: UpdateElevationDto,
  ) {
    return this.svc.updateElevation(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(elevationId),
      { name: dto.name, code: dto.code },
    )
  }

  /** Delete an elevation. */
  @Delete(':id/elevations/:elevationId')
  async deleteElevation(
    @Req() req: any,
    @Param('id') id: string,
    @Param('elevationId') elevationId: string,
  ) {
    return this.svc.deleteElevation(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(elevationId),
    )
  }

  // Assignments (building ↔ subcontractor)

  /** Assign a subcontractor to a building. */
  @Post(':id/assignments')
  async assign(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: AssignmentDto,
  ) {
    return this.svc.assignSubcontractor(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      Number(dto.buildingId),
      Number(dto.subcontractorId),
    )
  }

  /** Unassign a subcontractor from a building. */
  @Delete(':id/assignments')
  async unassign(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: AssignmentDto,
  ) {
    return this.svc.unassignSubcontractor(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      Number(dto.buildingId),
      Number(dto.subcontractorId),
    )
  }

  // Progress (daily report skeleton)

  /** Create a minimal daily progress entry with one item. */
  @Post(':id/progress')
  async createProgress(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: CreateProgressDto,
  ) {
    return this.svc.createProgress(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      {
        buildingId: Number(dto.buildingId),
        elevationId: Number(dto.elevationId),
        applicationId: dto.applicationId ? Number(dto.applicationId) : null,
        productId: dto.productId ? Number(dto.productId) : null,
        quantity: dto.quantity,
        unit: dto.unit,
        notes: dto.notes ?? null,
      },
    )
  }

  /** List recent progress for a project. */
  @Get(':id/progress')
  async listProgress(
    @Req() req: any,
    @Param('id') id: string,
    @Query('buildingId') buildingId?: string,
    @Query('elevationId') elevationId?: string,
  ) {
    return this.svc.listProgress(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      {
        buildingId: buildingId ? Number(buildingId) : undefined,
        elevationId: elevationId ? Number(elevationId) : undefined,
      },
    )
  }

  /** Delete a progress record. */
  @Delete(':id/progress/:progressId')
  async deleteProgress(
    @Req() req: any,
    @Param('id') id: string,
    @Param('progressId') progressId: string,
  ) {
    return this.svc.deleteProgress(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(progressId),
    )
  }

  // Reports (subcontractors create; FM/Admin/Subs can list)

  /** Create a report (one application or product per submission). */
  @Roles('subcontractor')
  @Post(':id/reports')
  async createReport(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: CreateProgressDto,
  ) {
    return this.svc.createProgress(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      {
        buildingId: Number(dto.buildingId),
        elevationId: Number(dto.elevationId),
        applicationId: dto.applicationId ? Number(dto.applicationId) : null,
        productId: dto.productId ? Number(dto.productId) : null,
        quantity: dto.quantity,
        unit: dto.unit,
        notes: dto.notes ?? null,
      },
    )
  }

  /** List reports. Subs see their own; FM/Admin see project-wide. */
  @Roles('admin', 'field manager', 'subcontractor')
  @Get(':id/reports')
  async listReports(
    @Req() req: any,
    @Param('id') id: string,
    @Query('buildingId') buildingId?: string,
    @Query('elevationId') elevationId?: string,
  ) {
    return this.svc.listReports(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      {
        buildingId: buildingId ? Number(buildingId) : undefined,
        elevationId: elevationId ? Number(elevationId) : undefined,
      },
    )
  }

  /** Delete a report (FM/Admin). */
  @Roles('admin', 'field manager')
  @Delete(':id/reports/:reportId')
  async deleteReport(
    @Req() req: any,
    @Param('id') id: string,
    @Param('reportId') reportId: string,
  ) {
    return this.svc.deleteProgress(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(reportId),
    )
  }

  // Approvals (FM/Admin)

  /** Review queue: pending reports for the project (filterable). */
  @Roles('admin', 'field manager')
  @Get(':id/reports/review-queue')
  async reviewQueue(
    @Req() req: any,
    @Param('id') id: string,
    @Query('buildingId') buildingId?: string,
    @Query('elevationId') elevationId?: string,
    @Query('status') status?: string,
  ) {
    return this.svc.reviewQueue(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      {
        buildingId: buildingId ? Number(buildingId) : undefined,
        elevationId: elevationId ? Number(elevationId) : undefined,
        status: status ?? 'pending',
      },
    )
  }

  /** Approve a report. */
  @Roles('admin', 'field manager')
  @Patch(':id/reports/:reportId/approve')
  async approveReport(
    @Req() req: any,
    @Param('id') id: string,
    @Param('reportId') reportId: string,
    @Body() dto: { reviewNotes?: string },
  ) {
    return this.svc.approveReport(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(reportId),
      dto.reviewNotes ?? null,
    )
  }

  /** Request changes on a report. */
  @Roles('admin', 'field manager')
  @Patch(':id/reports/:reportId/request-changes')
  async requestChangesReport(
    @Req() req: any,
    @Param('id') id: string,
    @Param('reportId') reportId: string,
    @Body() dto: { reviewNotes: string },
  ) {
    return this.svc.requestChangesReport(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(reportId),
      dto.reviewNotes,
    )
  }

  // Thumbnails

  /** Set project thumbnail. */
  @Roles('admin', 'field manager')
  @Post(':id/thumbnail')
  @UseInterceptors(FileInterceptor('file'))
  async setProjectThumbnail(
    @Req() req: any,
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.svc.setProjectThumbnail(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
      file,
    )
  }

  /** Remove project thumbnail. */
  @Roles('admin', 'field manager')
  @Delete(':id/thumbnail')
  async removeProjectThumbnail(@Req() req: any, @Param('id') id: string) {
    return this.svc.removeProjectThumbnail(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(id),
    )
  }

  /** Set elevation thumbnail. */
  @Roles('admin', 'field manager')
  @Post(':id/elevations/:elevationId/thumbnail')
  @UseInterceptors(FileInterceptor('file'))
  async setElevationThumbnail(
    @Req() req: any,
    @Param('id') _id: string,
    @Param('elevationId') elevationId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.svc.setElevationThumbnail(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(elevationId),
      file,
    )
  }

  /** Remove elevation thumbnail. */
  @Roles('admin', 'field manager')
  @Delete(':id/elevations/:elevationId/thumbnail')
  async removeElevationThumbnail(@Req() req: any, @Param('elevationId') elevationId: string) {
    return this.svc.removeElevationThumbnail(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(elevationId),
    )
  }
}