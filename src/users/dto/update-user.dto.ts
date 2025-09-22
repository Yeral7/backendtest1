import { IsEmail, IsEnum, IsString } from 'class-validator';

export class UpdateUserDto {
  @IsEmail()
  email?: string;

  @IsString()
  username?: string;

  @IsString()
  password?: string;

  @IsEnum(['user', 'admin'])
  role?: 'user' | 'admin';
}
