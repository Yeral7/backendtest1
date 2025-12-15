import { IsString, IsOptional, IsNumber, IsDateString, IsEnum } from 'class-validator';
import { LifecycleStage } from '@prisma/client';

export class UpdateProposalProjectDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsNumber()
  builderId?: number;

  @IsOptional()
  @IsNumber()
  estimatorId?: number;

  @IsOptional()
  @IsNumber()
  statusId?: number;

  @IsOptional()
  @IsNumber()
  locationId?: number;

  @IsOptional()
  @IsNumber()
  priorityId?: number;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsDateString()
  submissionDate?: string;

  @IsOptional()
  @IsDateString()
  followUpDate?: string;

  @IsOptional()
  @IsNumber()
  contractValue?: number;

  @IsOptional()
  @IsNumber()
  referenceProjectId?: number;

  @IsOptional()
  @IsEnum(LifecycleStage)
  lifecycleStage?: LifecycleStage;

  @IsOptional()
  @IsString()
  lostReason?: string;

  @IsOptional()
  @IsNumber()
  lostReasonByUserId?: number;
}
