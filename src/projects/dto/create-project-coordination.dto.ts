import { IsString, IsOptional, IsEnum, IsNotEmpty } from 'class-validator'
import { LifecycleStage, ProjectType } from '@prisma/client'

export class CreateProjectCoordinationDto {
  @IsString()
  @IsNotEmpty()
  name: string

  @IsString()
  @IsNotEmpty()
  exactLocation: string

  @IsEnum(LifecycleStage)
  @IsOptional()
  lifecycleStage?: LifecycleStage = LifecycleStage.AWARDED

  @IsEnum(ProjectType)
  @IsOptional()
  projectType?: ProjectType

  @IsString()
  @IsOptional()
  startDate?: string

  @IsString()
  @IsOptional()
  endDate?: string

  @IsString()
  @IsOptional()
  clientName?: string

  @IsString()
  @IsOptional()
  notes?: string
}
