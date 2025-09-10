import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { jwtConstants } from './constants';

// AuthModule wires up JWT and the AuthController/AuthService.
// It imports UsersModule so AuthService can validate credentials
// against our simple in-memory UsersService.
@Module({
  imports: [
    UsersModule,
    JwtModule.register({
      // Make JwtService available anywhere without re-importing the module
      global: true,
      secret: jwtConstants.secret,
      signOptions: { expiresIn: jwtConstants.expiresIn },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
