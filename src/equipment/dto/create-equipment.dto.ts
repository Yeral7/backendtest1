import { IsString, IsOptional, IsEnum, IsNotEmpty } from 'class-validator'
import { EquipmentStatus, EquipmentType } from '@prisma/client'

export class CreateEquipmentDto {
  @IsString()
  @IsNotEmpty()
  name: string

  @IsEnum(EquipmentType)
  type: EquipmentType

  @IsString()
  @IsOptional()
  serialCode?: string

  @IsEnum(EquipmentStatus)
  @IsOptional()
  status?: EquipmentStatus
}
