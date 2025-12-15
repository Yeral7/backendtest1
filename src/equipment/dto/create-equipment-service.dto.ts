import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator'
import { EquipmentServiceType } from '@prisma/client'

export class CreateEquipmentServiceDto {
  @IsString()
  @IsEnum(EquipmentServiceType)
  type!: EquipmentServiceType

  @IsString()
  scheduledStart!: string

  @IsString()
  scheduledEnd!: string

  @IsOptional()
  @IsString()
  notes?: string | null

  @IsOptional()
  @IsBoolean()
  autoResolve?: boolean
}
