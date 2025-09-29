import { IsInt, IsOptional, IsString, Min, ValidateIf } from 'class-validator';

export class AssignRoleDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  roleId?: number;

  // If roleId not present, require roleName
  @ValidateIf((o) => !o.roleId)
  @IsString()
  roleName?: string;
}
