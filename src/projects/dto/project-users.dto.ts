import { ArrayNotEmpty, IsArray, IsInt, Min } from 'class-validator'

/** DTO for assigning/unassigning users to/from a project. */
export class ProjectUsersDto {
  /** Non-empty array of user IDs (positive integers). */
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @Min(1, { each: true })
  users!: number[]
}
