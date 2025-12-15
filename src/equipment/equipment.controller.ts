import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common'
import { EquipmentService } from './equipment.service'
import { CreateEquipmentAssignmentDto } from './dto/create-equipment-assignment.dto'
import { CreateEquipmentServiceDto } from './dto/create-equipment-service.dto'
import { CreateEquipmentMovementDto } from './dto/create-equipment-movement.dto'
import { ApproveEquipmentRequestDto } from './dto/approve-equipment-request.dto'
import { CreateEquipmentRequestDto } from './dto/create-equipment-request.dto'
import { RejectEquipmentRequestDto } from './dto/reject-equipment-request.dto'
import { CreateEquipmentDto } from './dto/create-equipment.dto'
import { EquipmentType, EquipmentStatus } from '@prisma/client'

@Controller('equipment')
export class EquipmentController {
  constructor(private readonly svc: EquipmentService) {}

  private authUser(req: any) {
    const id = Number(req?.user?.sub ?? 0)
    const roles = req?.user?.roles ?? []
    return { id, roles }
  }

  // GET /api/v1/equipment?q=&type=&state=
  @Get()
  async list(
    @Req() req: any,
    @Query('q') q?: string,
    @Query('type') type?: string,
    @Query('state') state?: string,
  ) {
    return this.svc.listEquipment(
      this.authUser(req),
      {
        q: q || undefined,
        type: type || undefined,
        state: state || undefined,
      },
    )
  }

  @Get('events/fleet')
  async fleetEvents(@Req() req: any) {
    return this.svc.getFleetEvents(this.authUser(req))
  }

  @Post()
  async createEquipment(@Req() req: any, @Body() dto: CreateEquipmentDto) {
    return this.svc.createEquipment(this.authUser(req), dto)
  }

  @Get('requests')
  async listRequests(
    @Req() req: any,
    @Query('status') status?: string,
    @Query('type') type?: string,
  ) {
    return this.svc.listRequests(this.authUser(req), { status: status || undefined, type: type || undefined })
  }

  @Post('requests')
  async createRequest(@Req() req: any, @Body() dto: CreateEquipmentRequestDto) {
    return this.svc.createRequest(this.authUser(req), dto)
  }

  @Post('requests/:id/approve')
  async approveRequest(@Req() req: any, @Param('id') id: string, @Body() dto: ApproveEquipmentRequestDto) {
    return this.svc.approveRequest(this.authUser(req), Number(id), dto)
  }

  @Post('requests/:id/reject')
  async rejectRequest(@Req() req: any, @Param('id') id: string, @Body() dto: RejectEquipmentRequestDto) {
    return this.svc.rejectRequest(this.authUser(req), Number(id), dto)
  }

  // GET /api/v1/equipment/:id
  @Get(':id')
  async get(@Req() req: any, @Param('id') id: string) {
    return this.svc.getEquipment(this.authUser(req), Number(id))
  }

  // GET /api/v1/equipment/:id/timeline
  @Get(':id/timeline')
  async timeline(@Req() req: any, @Param('id') id: string) {
    return this.svc.getTimeline(this.authUser(req), Number(id))
  }

  // POST /api/v1/equipment/:id/assignments
  @Post(':id/assignments')
  async createAssignment(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: CreateEquipmentAssignmentDto,
  ) {
    return this.svc.createAssignment(
      this.authUser(req),
      Number(id),
      dto,
    )
  }

  // POST /api/v1/equipment/:id/services
  @Post(':id/services')
  async createService(@Req() req: any, @Param('id') id: string, @Body() dto: CreateEquipmentServiceDto) {
    return this.svc.createService(this.authUser(req), Number(id), dto)
  }

  @Post(':id/movements')
  async createMovement(@Req() req: any, @Param('id') id: string, @Body() dto: CreateEquipmentMovementDto) {
    return this.svc.createMovement(this.authUser(req), Number(id), dto)
  }
}
