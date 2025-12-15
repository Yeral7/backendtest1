import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProposalProjectDto } from './dto/create-proposal-project.dto';
import { UpdateProposalProjectDto } from './dto/update-proposal-project.dto';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class ProposalService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all projects in ESTIMATION lifecycle stage (Proposal Log projects)
   */
  async findAll() {
    const projects = await this.prisma.project.findMany({
      where: {
        // Show all projects in proposal log (not just ESTIMATION)
        // This allows tracking projects through their lifecycle
      },
      include: {
        builder: { select: { id: true, name: true } },
        estimator: { select: { id: true, name: true } },
        status: { select: { id: true, label: true } },
        location: { select: { id: true, name: true } },
        priorityRef: { select: { id: true, name: true } },
      },
      orderBy: { dueDate: 'asc' },
    });

    // Transform to match production API format
    return projects.map((project) => ({
      id: project.id,
      project_name: project.name,
      builder_id: project.builderId,
      builder_name: project.builder?.name || 'N/A',
      estimator_id: project.estimatorId,
      estimator_name: project.estimator?.name || 'N/A',
      status_id: project.statusId,
      status_label: project.status?.label || 'N/A',
      status_name: project.status?.label || 'N/A',
      lifecycle_stage: project.lifecycleStage,
      lost_reason: project.lostReason,
      location_id: project.locationId,
      location_name: project.location?.name || 'N/A',
      due_date: project.dueDate,
      submission_date: project.submissionDate,
      follow_up_date: project.followUpDate,
      contract_value: project.contractValue,
      reference_project_id: project.referenceProjectId,
      priority_id: project.priorityId,
      priority_name: project.priorityRef?.name || 'Not Set',
    }));
  }

  /**
   * Get a single proposal project by ID
   */
  async findOne(id: number) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        builder: { select: { id: true, name: true } },
        estimator: { select: { id: true, name: true } },
        status: { select: { id: true, label: true } },
        location: { select: { id: true, name: true } },
        priorityRef: { select: { id: true, name: true } },
        contacts: true,
        drawings: true,
        projectNotes: {
          include: {
            author: { select: { id: true, username: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${id} not found`);
    }

    return project;
  }

  /**
   * Create a new proposal project
   */
  async create(dto: CreateProposalProjectDto) {
    const project = await this.prisma.project.create({
      data: {
        name: dto.name,
        lifecycleStage: dto.lifecycleStage || 'ESTIMATION',
        builderId: dto.builderId || null,
        estimatorId: dto.estimatorId || null,
        statusId: dto.statusId || null,
        locationId: dto.locationId || null,
        priorityId: dto.priorityId || null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        submissionDate: dto.submissionDate ? new Date(dto.submissionDate) : null,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : null,
        contractValue: dto.contractValue ? new Decimal(dto.contractValue) : null,
        referenceProjectId: dto.referenceProjectId || null,
        lostReason: dto.lostReason || null,
        lostReasonByUserId: dto.lostReasonByUserId || null,
      },
    });

    return { success: true, id: project.id };
  }

  /**
   * Update a proposal project
   */
  async update(id: number, dto: UpdateProposalProjectDto) {
    // Verify project exists
    const existing = await this.prisma.project.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Project with ID ${id} not found`);
    }

    await this.prisma.project.update({
      where: { id },
      data: {
        name: dto.name,
        lifecycleStage: dto.lifecycleStage,
        builderId: dto.builderId,
        estimatorId: dto.estimatorId,
        statusId: dto.statusId,
        locationId: dto.locationId,
        priorityId: dto.priorityId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        submissionDate: dto.submissionDate ? new Date(dto.submissionDate) : undefined,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : undefined,
        contractValue: dto.contractValue !== undefined ? new Decimal(dto.contractValue) : undefined,
        referenceProjectId: dto.referenceProjectId,
        lostReason: dto.lostReason,
        lostReasonByUserId: dto.lostReasonByUserId,
      },
    });

    return { success: true, id };
  }

  /**
   * Delete a proposal project
   */
  async delete(id: number) {
    // Verify project exists
    const existing = await this.prisma.project.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Project with ID ${id} not found`);
    }

    await this.prisma.project.delete({
      where: { id },
    });

    return { success: true };
  }
}
