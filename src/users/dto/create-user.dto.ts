// Minimal DTOs without class-validator to avoid extra dependencies for now.
export class CreateUserDto {
  email: string;
  username: string;
  password: string;
}
