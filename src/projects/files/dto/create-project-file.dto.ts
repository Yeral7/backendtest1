import { IsString, IsOptional, IsEnum } from 'class-validator';
import { FileCategory } from '@prisma/client';

export class CreateProjectFileDto {
  @IsString()
  name: string;

  @IsString()
  url: string;

  @IsEnum(FileCategory)
  category: FileCategory;

  @IsOptional()
  @IsString()
  size?: string;

  @IsOptional()
  @IsString()
  fileType?: string;
}
