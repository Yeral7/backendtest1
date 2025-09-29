import { IsEmail, IsNotEmpty, IsString, IsStrongPassword } from 'class-validator';

// Basic validation decorators for incoming payloads.
export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  @IsStrongPassword(
    {
      minLength: 12,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1,
    },
    { message: 'Weak password: use uppercase, lowercase, numbers, and symbols' },
  )
  password: string;
}
