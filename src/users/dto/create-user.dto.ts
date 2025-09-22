import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

// Basic validation decorators for incoming payloads.
export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  username: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
