import { Module, forwardRef } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { RolesGuard } from '../auth/roles.guard';
import { AuthModule } from '../auth/auth.module';

// UsersModule exposes user-related services and endpoints.
// We register AuthGuard here so @UseGuards(AuthGuard) can be resolved.
@Module({
  imports: [PrismaModule, forwardRef(() => AuthModule)],
  providers: [UsersService, RolesGuard],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
