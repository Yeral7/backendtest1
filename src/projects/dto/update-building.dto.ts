import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

/** DTO: Update a Building. */
export class UpdateBuildingDto {
  /** Optional new building name. */
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string
}
