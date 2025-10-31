import { IsInt, IsOptional, IsString, IsIn, Min, IsNumberString } from 'class-validator'

/** DTO: Create a daily progress entry (ElevationProgress + one item). */
export class CreateProgressDto {
  /** Building the elevation belongs to. */
  @IsInt()
  @Min(1)
  buildingId!: number

  /** Elevation where work occurred. */
  @IsInt()
  @Min(1)
  elevationId!: number

  /** Optional application when reporting by recipe. */
  @IsOptional()
  @IsInt()
  @Min(1)
  applicationId?: number

  /** Optional product when reporting by product. */
  @IsOptional()
  @IsInt()
  @Min(1)
  productId?: number

  /** Decimal quantity as string (e.g., "3.75"). */
  @IsNumberString()
  quantity!: string

  /** Unit for the quantity. */
  @IsString()
  @IsIn(['SQ', 'LF', 'EACH'])
  unit!: 'SQ' | 'LF' | 'EACH'

  /** Optional note from submitter. */
  @IsOptional()
  @IsString()
  notes?: string
}
