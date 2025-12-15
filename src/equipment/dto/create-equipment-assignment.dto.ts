import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator'

export class CreateEquipmentAssignmentDto {
  @IsInt()
  @Min(1)
  projectId!: number

  @IsString()
  startDate!: string

  @IsOptional()
  @IsString()
  endDate?: string | null

  @IsOptional()
  @IsBoolean()
  autoResolve?: boolean
}
