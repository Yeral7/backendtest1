import { Module } from '@nestjs/common'
import { PrismaModule } from '../prisma/prisma.module'
import { AuthModule } from '../auth/auth.module'

import { EquipmentService } from './equipment.service'
import { EquipmentController } from './equipment.controller'

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [EquipmentService],
  controllers: [EquipmentController],
  exports: [EquipmentService],
})
export class EquipmentModule {}
