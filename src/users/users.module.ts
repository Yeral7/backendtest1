import { Module, forwardRef } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { AuthGuard } from '../auth/auth.guard';

// UsersModule exposes user-related services and endpoints.
// We register AuthGuard here so @UseGuards(AuthGuard) can be resolved.
@Module({
  providers: [UsersService, AuthGuard],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
