import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { BuildersController } from './builders.controller';
import { BuildersService } from './builders.service';
import { BuilderContactsController } from './contacts/builder-contacts.controller';
import { BuilderContactsService } from './contacts/builder-contacts.service';

@Module({
  imports: [PrismaModule],
  controllers: [BuildersController, BuilderContactsController],
  providers: [BuildersService, BuilderContactsService],
  exports: [BuildersService, BuilderContactsService],
})
export class BuildersModule {}
