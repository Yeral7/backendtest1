import { Body, Controller, HttpCode, HttpStatus, Post, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignInDto } from './dto/sign-in.dto';

// Handles authentication-related endpoints.
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // POST /api/v1/auth/login
  // Accepts email and password, returns a JWT access token when valid.
  @HttpCode(HttpStatus.OK)
  @Post('login')
  signIn(@Body() dto: SignInDto) {
    // Guard against missing or malformed request bodies to avoid 500 errors
    if (!dto || !dto.email || !dto.password) {
      throw new BadRequestException('Request body must include email and password');
    }
    return this.authService.signIn(dto.email, dto.password);
  }

  // POST /api/v1/auth/refresh
  // Accepts a refresh_token in the JSON body and returns a new short-lived access_token.
  // This is designed to be called by the Next.js API route, which reads the HttpOnly cookie
  // from the browser and forwards it here in the request body.
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  refresh(@Body('refresh_token') refreshToken?: string) {
    if (!refreshToken) {
      throw new BadRequestException('refresh_token is required');
    }
    return this.authService.refresh(refreshToken);
  }
}
