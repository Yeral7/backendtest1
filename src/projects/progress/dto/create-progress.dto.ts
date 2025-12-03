import { IsInt, IsOptional, IsString, IsIn, Min, IsNumberString } from 'class-validator'

export class CreateProgressDto {
  @IsInt()
  @Min(1)
  buildingId!: number

  @IsInt()
  @Min(1)
  elevationId!: number

  @IsOptional()
  @IsInt()
  @Min(1)
  applicationId?: number

  @IsOptional()
  @IsInt()
  @Min(1)
  productId?: number

  @IsNumberString()
  quantity!: string

  @IsString()
  @IsIn(['SQ', 'LF', 'EACH'])
  unit!: 'SQ' | 'LF' | 'EACH'

  @IsOptional()
  @IsString()
  notes?: string
}
