import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator'

const EQUIPMENT_REQUEST_TYPES = ['ASSIGNMENT', 'MOVEMENT'] as const
const EQUIPMENT_TYPES = ['TRUCK', 'MANLIFT', 'FORKLIFT', 'VAN'] as const

export class CreateEquipmentRequestDto {
  @IsIn(EQUIPMENT_REQUEST_TYPES as unknown as string[])
  type!: (typeof EQUIPMENT_REQUEST_TYPES)[number]

  @IsInt()
  @Min(1)
  projectId!: number

  @IsOptional()
  @IsIn(EQUIPMENT_TYPES as unknown as string[])
  requestedType?: (typeof EQUIPMENT_TYPES)[number] | null

  @IsOptional()
  @IsInt()
  @Min(1)
  equipmentId?: number | null

  @IsString()
  startDate!: string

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
  @IsInt()
  @Min(1)
  requestedById?: number
}
