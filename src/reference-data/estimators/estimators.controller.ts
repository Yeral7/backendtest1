import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { EstimatorsService } from './estimators.service';

@Controller('estimators')
export class EstimatorsController {
  constructor(private readonly estimatorsService: EstimatorsService) {}

  @Get()
  findAll() {
    return this.estimatorsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.estimatorsService.findOne(id);
  }
}
