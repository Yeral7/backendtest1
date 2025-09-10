import { Injectable } from '@nestjs/common';

// Very small demo user entity. Passwords are plain text for demo only.
export type UserEntity = {
  userId: number;
  username: string;
  email: string;
  password: string;
};

@Injectable()
export class UsersService {
  // In-memory users for demo/testing (no DB yet)
  private readonly users: UserEntity[] = [
    { userId: 1, username: 'Gerardo', email: 'gerardo@example.com', password: 'changeme' },
    { userId: 2, username: 'Alain', email: 'alain@example.com', password: 'guess' },
  ];

  async findByEmail(email: string): Promise<UserEntity | undefined> {
    return this.users.find((u) => u.email === email);
  }
}
