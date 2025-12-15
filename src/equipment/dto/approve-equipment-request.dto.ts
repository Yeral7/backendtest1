import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator'

export class ApproveEquipmentRequestDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  equipmentId?: number | null

  @IsOptional()
  @IsString()
  startDate?: string

  @IsOptional()
  @IsString()
  endDate?: string | null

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
  @IsString()
  decisionNote?: string | null

  @IsOptional()
  @IsBoolean()
  autoResolve?: boolean
}
