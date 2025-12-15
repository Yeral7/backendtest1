import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator'

export class CreateEquipmentMovementDto {
  @IsString()
  startDate!: string

  @IsOptional()
  @IsInt()
  @Min(1)
  fromProjectId?: number | null

  @IsOptional()
  @IsInt()
  @Min(1)
  toProjectId?: number | null

  @IsOptional()
  @IsString()
  notes?: string | null

  @IsOptional()
  @IsBoolean()
  autoResolve?: boolean
}
