import { IsInt, Min } from 'class-validator'

/** DTO: Assign/unassign a subcontractor to a Building. */
export class AssignmentDto {
  /** Building ID inside the project. */
  @IsInt()
  @Min(1)
  buildingId!: number

  /** Subcontractor user ID. */
  @IsInt()
  @Min(1)
  subcontractorId!: number
}
