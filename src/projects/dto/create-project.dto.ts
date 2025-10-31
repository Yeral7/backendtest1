import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

/** DTO for creating a new project. */
export class CreateProjectDto {
  /** Project name (2-120 characters). */
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string

  /** Optional project description (max 1000 characters). */
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string
}
