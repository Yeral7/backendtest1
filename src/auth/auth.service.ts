import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { jwtConstants } from './constants';

// AuthService handles login and JWT creation.
@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  // Validates credentials and returns both access and refresh tokens.
  // Access token uses JwtModule default (expiresIn from constants). Refresh token uses a separate secret and longer ttl.
  async signIn(
    email: string,
    password: string,
  ): Promise<{ access_token: string; refresh_token: string }> {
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

    // Short-lived access token
    const access_token = await this.jwtService.signAsync(payload);
    // Longer-lived refresh token (separate secret and ttl)
    const refresh_token = await this.jwtService.signAsync(payload, {
      secret: jwtConstants.refreshSecret,
      expiresIn: jwtConstants.refreshExpiresIn,
    });
    return { access_token, refresh_token };
  }

  // Verifies the refresh token and issues a new short-lived access token.
  async refresh(refreshToken: string): Promise<{ access_token: string }> {
    if (!refreshToken) {
      throw new UnauthorizedException('Missing refresh token');
    }
    let decoded: any;
    try {
      decoded = await this.jwtService.verifyAsync(refreshToken, {
        secret: jwtConstants.refreshSecret,
      });
    } catch (e) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Re-issue access token using fields from the refresh token payload
    const payload = {
      sub: decoded.sub,
      username: decoded.username,
      email: decoded.email,
      roles: decoded.roles,
    };
    const access_token = await this.jwtService.signAsync(payload);
    return { access_token };
  }
}
