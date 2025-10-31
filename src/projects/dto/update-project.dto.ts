import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

/** DTO for updating an existing project. All fields are optional. */
export class UpdateProjectDto {
  /** Optional new project name (2-120 characters). */
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string

  /** Optional new description (max 1000 characters). */
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string
}
