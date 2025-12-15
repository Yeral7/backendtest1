import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  ParseIntPipe,
} from '@nestjs/common';
import { ProposalService } from './proposal.service';
import { CreateProposalProjectDto } from './dto/create-proposal-project.dto';
import { UpdateProposalProjectDto } from './dto/update-proposal-project.dto';

@Controller('proposal-log/projects')
export class ProposalController {
  constructor(private readonly proposalService: ProposalService) {}

  /**
   * GET /projects/proposals
   * List all projects in ESTIMATION stage (Proposal Log)
   */
  @Get()
  findAll() {
    return this.proposalService.findAll();
  }

  /**
   * GET /projects/proposals/:id
   * Get a single proposal project with details
   */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.proposalService.findOne(id);
  }

  /**
   * POST /projects/proposals
   * Create a new proposal project
   */
  @Post()
  create(@Body() dto: CreateProposalProjectDto) {
    return this.proposalService.create(dto);
  }

  /**
   * PUT /projects/proposals/:id
   * Update a proposal project
   */
  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProposalProjectDto,
  ) {
    return this.proposalService.update(id, dto);
  }

  /**
   * DELETE /projects/proposals/:id
   * Delete a proposal project
   */
  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.proposalService.delete(id);
  }
}
