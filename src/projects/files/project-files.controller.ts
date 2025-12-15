import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  Req,
  UseGuards,
  GoneException,
} from '@nestjs/common';
import { ProjectFilesService } from './project-files.service';
import { CreateProjectFileDto } from './dto/create-project-file.dto';
import { AuthGuard } from '../../auth/auth.guard';
import { FileCategory } from '@prisma/client';

@Controller('projects/:projectId/files')
export class ProjectFilesController {
  constructor(private readonly projectFilesService: ProjectFilesService) {}

  @Get()
  async list(
    @Param('projectId') projectId: string,
    @Query('category') category?: string,
  ) {
    const cat = category ? (category.toUpperCase() as FileCategory) : undefined;
    return this.projectFilesService.listByProject(Number(projectId), cat);
  }

  @Get('categories')
  getCategories() {
    return this.projectFilesService.getCategories();
  }

  // TODO: Re-enable AuthGuard when auth is implemented
  // @UseGuards(AuthGuard)
  @Post()
  async create(
    @Param('projectId') projectId: string,
    @Body() dto: CreateProjectFileDto,
    @Req() req: any,
  ) {
    // TODO: Get from JWT when auth is re-enabled
    const uploadedBy = req.user?.sub ? Number(req.user.sub) : 1;
    return this.projectFilesService.create({
      projectId: Number(projectId),
      ...dto,
      uploadedBy,
    });
  }

  // TODO: Re-enable AuthGuard when auth is implemented
  // @UseGuards(AuthGuard)
  @Post('upload')
  async uploadDisabled() {
    throw new GoneException('File uploads are disabled. Add a link using POST /projects/:projectId/files.');
  }

  // TODO: Re-enable AuthGuard when auth is implemented
  // @UseGuards(AuthGuard)
  @Delete(':fileId')
  async delete(
    @Param('fileId') fileId: string,
    @Req() req: any,
  ) {
    const userId = req.user?.sub ? Number(req.user.sub) : 1;
    return this.projectFilesService.delete(Number(fileId), userId);
  }
}
