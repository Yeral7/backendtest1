import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

export class UpdateElevationDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string

  @IsOptional()
  @IsString()
  @MaxLength(32)
  code?: string
}
