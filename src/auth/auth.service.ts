import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

// AuthService handles login and JWT creation.
@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  // Very simple credential check against in-memory users.
  // Returns a signed JWT as { access_token } when valid.
  async signIn(
    email: string,
    password: string,
  ): Promise<{ access_token: string }> {
    const user = await this.usersService.findByEmailWithPassword(email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid email or password');
    }
    // Minimal payload with the fields we care about.
    // Include role names from join table
    const roles = await this.usersService.getRolesForUser(user.id);
    const payload = {
      sub: user.id,
      username: user.username,
      email: user.email,
      roles,
    };

    const access_token = await this.jwtService.signAsync(payload);
    return { access_token };
  }
}
