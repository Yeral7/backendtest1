import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

/** DTO: Create an Elevation inside a Building. */
export class CreateElevationDto {
  /** Elevation name (2-120 chars). */
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string

  /** Optional code like 'EN-01'. */
  @IsOptional()
  @IsString()
  @MaxLength(32)
  code?: string
}
