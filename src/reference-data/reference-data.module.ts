import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { StatusesController } from './statuses/statuses.controller';
import { StatusesService } from './statuses/statuses.service';
import { EstimatorsController } from './estimators/estimators.controller';
import { EstimatorsService } from './estimators/estimators.service';
import { LocationsController } from './locations/locations.controller';
import { LocationsService } from './locations/locations.service';
import { PrioritiesController } from './priorities/priorities.controller';
import { PrioritiesService } from './priorities/priorities.service';

@Module({
  imports: [PrismaModule],
  controllers: [
    StatusesController,
    EstimatorsController,
    LocationsController,
    PrioritiesController,
  ],
  providers: [
    StatusesService,
    EstimatorsService,
    LocationsService,
    PrioritiesService,
  ],
  exports: [
    StatusesService,
    EstimatorsService,
    LocationsService,
    PrioritiesService,
  ],
})
export class ReferenceDataModule {}
