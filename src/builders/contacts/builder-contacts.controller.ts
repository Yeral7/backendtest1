import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import {
  BuilderContactsService,
  CreateBuilderContactDto,
  UpdateBuilderContactDto,
} from './builder-contacts.service';

@Controller('builder-contacts')
export class BuilderContactsController {
  constructor(private readonly contactsService: BuilderContactsService) {}

  // GET /builder-contacts?builderId=1
  @Get()
  findByBuilder(@Query('builderId', ParseIntPipe) builderId: number) {
    return this.contactsService.findByBuilder(builderId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.contactsService.findOne(id);
  }

  // POST /builder-contacts?builderId=1
  @Post()
  create(
    @Query('builderId', ParseIntPipe) builderId: number,
    @Body() data: CreateBuilderContactDto,
  ) {
    return this.contactsService.create(builderId, data);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateBuilderContactDto,
  ) {
    return this.contactsService.update(id, data);
  }

  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.contactsService.delete(id);
  }
}
