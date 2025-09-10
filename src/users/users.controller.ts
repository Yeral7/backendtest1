import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';

// Exposes user-related endpoints.
@Controller('users')
export class UsersController {
  // GET /api/v1/users/profile
  // Requires a valid Bearer token; returns username and email from the token payload.
  @UseGuards(AuthGuard)
  @Get('profile')
  getProfile(@Req() req: any) {
    const { username, email } = req.user || {};
    return { username, email };
  }
}
