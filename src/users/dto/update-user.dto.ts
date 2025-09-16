export class UpdateUserDto {
  email?: string;
  username?: string;
  password?: string;
  role?: 'user' | 'admin';
}
