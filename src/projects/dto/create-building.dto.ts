import { IsString, MinLength, MaxLength } from 'class-validator'

/** DTO: Create a Building inside a Project. */
export class CreateBuildingDto {
  /** Building name (2-120 chars). */
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string
}
