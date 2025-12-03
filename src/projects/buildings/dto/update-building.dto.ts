import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

export class UpdateBuildingDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string
}
