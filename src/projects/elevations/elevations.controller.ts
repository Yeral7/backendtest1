import { Body, Controller, Delete, Param, Patch, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { AuthGuard } from '../../auth/auth.guard'
import { RolesGuard } from '../../auth/roles.guard'
import { Roles } from '../../auth/roles.decorator'
import { ElevationsService } from './elevations.service'
import { CreateElevationDto, UpdateElevationDto } from './dto'

@Controller('buildings/:buildingId/elevations')
@UseGuards(AuthGuard, RolesGuard)
@Roles('admin', 'field manager')
export class ElevationsController {
  constructor(private readonly svc: ElevationsService) {}

  @Post()
  async create(@Req() req: any, @Param('buildingId') buildingId: string, @Body() dto: CreateElevationDto) {
    return this.svc.create(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(buildingId),
      { name: dto.name, code: dto.code },
    )
  }

  @Patch(':elevationId')
  async update(@Req() req: any, @Param('elevationId') elevationId: string, @Body() dto: UpdateElevationDto) {
    return this.svc.update(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(elevationId),
      { name: dto.name, code: dto.code },
    )
  }

  @Delete(':elevationId')
  async delete(@Req() req: any, @Param('elevationId') elevationId: string) {
    return this.svc.delete(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(elevationId),
    )
  }

  @Post(':elevationId/thumbnail')
  @UseInterceptors(FileInterceptor('file'))
  async setThumbnail(
    @Req() req: any,
    @Param('elevationId') elevationId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.svc.setThumbnail(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(elevationId),
      file,
    )
  }

  @Delete(':elevationId/thumbnail')
  async removeThumbnail(@Req() req: any, @Param('elevationId') elevationId: string) {
    return this.svc.removeThumbnail(
      { id: Number(req.user.sub), roles: req.user.roles ?? [] },
      Number(elevationId),
    )
  }
}
