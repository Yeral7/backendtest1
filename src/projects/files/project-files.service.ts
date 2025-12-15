import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FileCategory } from '@prisma/client';

interface CreateProjectFileParams {
  projectId: number;
  name: string;
  url: string;
  category: FileCategory;
  size?: string;
  fileType?: string;
  uploadedBy?: number;
}

interface UploadProjectFileParams {
  projectId: number;
  category: FileCategory;
  uploadedBy: number;
  file: Express.Multer.File;
}

@Injectable()
export class ProjectFilesService {
  private supabasePromise?: Promise<any>;
  private readonly bucketName: string;

  constructor(private readonly prisma: PrismaService) {
    this.bucketName = process.env.SUPABASE_BUCKET || 'files';
  }

  private async getSupabase(): Promise<any> {
    if (!this.supabasePromise) {
      const url = process.env.SUPABASE_URL as string;
      const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY) as string;
      if (!url || !key) {
        throw new Error('Supabase credentials are not set.');
      }
      this.supabasePromise = import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key));
    }
    return this.supabasePromise;
  }

  private makeObjectKey(projectId: number, originalname: string): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeName = (originalname || 'file').toLowerCase().replace(/[^a-z0-9._-]/gi, '_');
    return `projects/${projectId}/${timestamp}-${safeName}`;
  }

  async listByProject(projectId: number, category?: FileCategory) {
    const where: any = { 
      projectId, 
      deletedAt: null 
    };
    
    if (category) {
      where.category = category;
    }

    const files = await this.prisma.projectFile.findMany({
      where,
      include: {
        uploader: {
          select: { id: true, username: true },
        },
      },
      orderBy: { uploadedAt: 'desc' },
    });

    return files.map((f) => ({
      id: f.id,
      name: f.name,
      url: f.url,
      category: f.category,
      size: f.size,
      fileType: f.fileType,
      uploadedAt: f.uploadedAt,
      uploadedBy: f.uploader ? { id: f.uploader.id, name: f.uploader.username } : null,
    }));
  }

  async create(params: CreateProjectFileParams) {
    const { projectId, name, url, category, size, fileType, uploadedBy } = params;

    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }

    const file = await this.prisma.projectFile.create({
      data: {
        projectId,
        name,
        url,
        category,
        size,
        fileType,
        uploadedBy,
      },
      include: {
        uploader: { select: { id: true, username: true } },
      },
    });

    return {
      id: file.id,
      name: file.name,
      url: file.url,
      category: file.category,
      size: file.size,
      fileType: file.fileType,
      uploadedAt: file.uploadedAt,
      uploadedBy: file.uploader ? { id: file.uploader.id, name: file.uploader.username } : null,
    };
  }

  async upload(params: UploadProjectFileParams) {
    const { projectId, category, uploadedBy, file } = params;

    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }

    // Upload directly to Supabase storage
    const objectKey = this.makeObjectKey(projectId, file.originalname);
    const supabase = await this.getSupabase();
    
    const { error: upErr } = await supabase.storage
      .from(this.bucketName)
      .upload(objectKey, file.buffer, {
        cacheControl: '3600',
        contentType: file.mimetype,
        upsert: false,
      });
    
    if (upErr) {
      console.error('Supabase upload error:', upErr);
      throw new ForbiddenException(`Upload failed: ${upErr.message}`);
    }

    // Get public URL
    const { data: urlData } = supabase.storage.from(this.bucketName).getPublicUrl(objectKey);
    const url = urlData?.publicUrl || '';

    // Determine file type from extension
    const ext = file.originalname.split('.').pop()?.toLowerCase() || '';
    let fileType = 'file';
    if (['pdf'].includes(ext)) fileType = 'pdf';
    else if (['xls', 'xlsx'].includes(ext)) fileType = 'excel';
    else if (['doc', 'docx'].includes(ext)) fileType = 'doc';
    else if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) fileType = 'image';

    // Format size
    const sizeBytes = file.size;
    let size = '';
    if (sizeBytes >= 1024 * 1024) {
      size = `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
    } else if (sizeBytes >= 1024) {
      size = `${(sizeBytes / 1024).toFixed(0)} KB`;
    } else {
      size = `${sizeBytes} B`;
    }

    // Create project file record
    const projectFile = await this.prisma.projectFile.create({
      data: {
        projectId,
        name: file.originalname,
        url,
        category,
        size,
        fileType,
        uploadedBy,
      },
      include: {
        uploader: { select: { id: true, username: true } },
      },
    });

    return {
      id: projectFile.id,
      name: projectFile.name,
      url: projectFile.url,
      category: projectFile.category,
      size: projectFile.size,
      fileType: projectFile.fileType,
      uploadedAt: projectFile.uploadedAt,
      uploadedBy: projectFile.uploader ? { id: projectFile.uploader.id, name: projectFile.uploader.username } : null,
    };
  }

  async delete(id: number, userId?: number) {
    const file = await this.prisma.projectFile.findUnique({ where: { id } });
    if (!file || file.deletedAt) {
      throw new NotFoundException(`File ${id} not found`);
    }

    // Soft delete
    await this.prisma.projectFile.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { success: true };
  }

  getCategories() {
    return [
      { id: 'FULL_MATERIAL_LIST', label: 'Material List', color: 'blue' },
      { id: 'DRAWINGS_LINK', label: 'Drawings', color: 'purple' },
      { id: 'SUBMITTALS', label: 'Submittals', color: 'emerald' },
      { id: 'SCOPE_OF_WORK_CONTRACT', label: 'Contracts', color: 'amber' },
      { id: 'JOB_SHEETS', label: 'Job Sheets', color: 'cyan' },
      { id: 'CHANGE_ORDERS', label: 'Change Orders', color: 'rose' },
      { id: 'SCO', label: 'SCO', color: 'orange' },
    ];
  }
}
