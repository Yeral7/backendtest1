import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Express } from 'express';
import sharp from 'sharp';
// import { v4 as uuid } from 'uuid';

type CreateParams = {
  ownerId: number;
  file: Express.Multer.File;
  type?: string;
};

type UpdateParams = {
  id: number;
  user: { sub: number; role?: string };
  file?: Express.Multer.File;
  replace: boolean;
  name?: string;
  type?: string;
};

type RemoveParams = {
  id: number;
  user: { sub: number; role?: string };
};

type CreateWithThumbnailParams = {
  ownerId: number;
  file: Express.Multer.File;
  type?: string;
  fileableId?: bigint | number;
  fileableType?: bigint | number;
};

// Handles file uploads, updates, deletions, and thumbnail generation (Supabase + Prisma)
@Injectable()
export class FilesService {
  // Cached Supabase client (created on first use)
  private supabasePromise?: Promise<any>;
  // Target storage bucket name (defaults to 'files')
  private readonly bucketName: string;

  constructor(private readonly prisma: PrismaService) {
    this.bucketName = process.env.SUPABASE_BUCKET || 'files';
  }

  // Lazily create and cache Supabase client using env vars
  private async getSupabase(): Promise<any> {
    if (!this.supabasePromise) {
      const url = process.env.SUPABASE_URL as string;
      const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY) as string;
      if (!url || !key) {
        throw new Error('Supabase credentials are not set. Please define SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_ANON_KEY).');
      }
      this.supabasePromise = import('@supabase/supabase-js').then(({ createClient }) => createClient(url, key));
    }
    return this.supabasePromise;
  }

  // Get lowercase file extension from a filename
  private getExtension(filename: string): string {
    const idx = filename.lastIndexOf('.');
    return idx >= 0 ? filename.slice(idx + 1).toLowerCase() : '';
  }

  // Simple ACL: allow owner or admin
  private isOwnerOrAdmin(user: { sub: number; role?: string }, ownerId: number): boolean {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return Number(user.sub) === Number(ownerId);
  }

  // Build storage key: users/{ownerId}/{ISO-timestamp}-{sanitizedName}
  private makeObjectKey(ownerId: number, originalname: string): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeName = (originalname || 'file')
      .toLowerCase()
      .replace(/[^a-z0-9._-]/gi, '_');
    return `users/${ownerId}/${timestamp}-${safeName}`;
  }

  // Upload a generic file and persist metadata (not a thumbnail)
  async create(params: CreateParams) {
    const { ownerId, file, type } = params;
    if (!file) throw new NotFoundException('File not provided');

    const name = file.originalname;
    const mime = file.mimetype;
    const size = file.size;
    const extension = this.getExtension(name);

    // Upload to Supabase Storage (memory buffer)
    const objectKey = this.makeObjectKey(ownerId, name);
    const supabase = await this.getSupabase();
    const { error: upErr } = await supabase.storage
      .from(this.bucketName)
      .upload(objectKey, file.buffer, {
        cacheControl: '3600',
        contentType: mime,
        upsert: false,
      });
    if (upErr) {
      throw new ForbiddenException(`Upload failed: ${upErr.message}`);
    }

    const created = await this.prisma.file.create({
      data: {
        ownerId,
        path: objectKey,
        name,
        size,
        extension,
        mime,
        type: type ?? undefined,
      },
    });
    return created;
  }

  // Update file metadata or replace the stored object when replace=true and a file is provided
  async update(params: UpdateParams) {
    const { id, user, file, replace, name, type } = params;

    const current = await this.prisma.file.findFirst({ where: { id, deletedAt: null } });
    if (!current) throw new NotFoundException('File not found');

    if (!this.isOwnerOrAdmin(user, current.ownerId)) {
      throw new ForbiddenException('Forbidden');
    }

    let dataToUpdate: any = {};

    if (typeof name === 'string' && name.length > 0) {
      dataToUpdate.name = name;
    }
    if (typeof type === 'string' && type.length > 0) {
      dataToUpdate.type = type;
    }

    if (replace && file) {
      // Overwrite existing object with the new upload
      const supabase = await this.getSupabase();
      const { error: upErr } = await supabase.storage
        .from(this.bucketName)
        .upload(current.path, file.buffer, {
          cacheControl: '3600',
          contentType: file.mimetype,
          upsert: true,
        });
      if (upErr) {
        throw new ForbiddenException(`Replace upload failed: ${upErr.message}`);
      }

      dataToUpdate.size = file.size;
      dataToUpdate.mime = file.mimetype;
      dataToUpdate.extension = this.getExtension(file.originalname);

      // If caller didn't send a new display name, keep the existing one
      if (!dataToUpdate.name) {
        dataToUpdate.name = current.name;
      }
    }

    const updated = await this.prisma.file.update({
      where: { id },
      data: dataToUpdate,
    });
    return updated;
  }

  // Remove the stored object from Supabase and soft-delete the DB row
  async remove(params: RemoveParams) {
    const { id, user } = params;
    const current = await this.prisma.file.findFirst({ where: { id, deletedAt: null } });
    if (!current) throw new NotFoundException('File not found');

    if (!this.isOwnerOrAdmin(user, current.ownerId)) {
      throw new ForbiddenException('Forbidden');
    }

    // Remove from Supabase Storage
    const supabase = await this.getSupabase();
    const { error: delErr } = await supabase.storage
      .from(this.bucketName)
      .remove([current.path]);
    if (delErr) {
      // Non-fatal: mark as deleted even if the object wasn't found in storage
    }

    await this.prisma.file.update({ where: { id }, data: { deletedAt: new Date() } });
    return { ok: true };
  }

  // Resolve a public URL for a stored object path
  async getPublicUrl(path: string) {
    const supabase = await this.getSupabase();
    const { data } = supabase.storage.from(this.bucketName).getPublicUrl(path);
    return data?.publicUrl ?? null;
  }

  // Create an original and a 300x300 thumbnail; persist a File row for the thumbnail and return both URLs
  async createWithThumbnail(params: CreateWithThumbnailParams) {
    const { ownerId, file, type, fileableId, fileableType } = params;
    if (!file) throw new NotFoundException('File not provided');

    const id = 'uuid()--' + Date.now(); // Temporary ID for storage keys
    // Storage keys for the pair
    const originalKey = `images/original/${id}.jpg`;
    const thumbnailKey = `images/thumbnails/${id}.jpg`;

    const supabase = await this.getSupabase();

    const originalBuffer = await sharp(file.buffer).jpeg({ quality: 90 }).toBuffer();
    const thumbnailBuffer = await sharp(file.buffer).resize(300, 300, { fit: 'cover' }).jpeg({ quality: 85 }).toBuffer();

    // Upload original (JPEG)
    const { error: originalErr } = await supabase.storage
      .from(this.bucketName)
      .upload(originalKey, originalBuffer, { cacheControl: '3600', contentType: 'image/jpeg', upsert: false });
    if (originalErr) throw new ForbiddenException(`Upload failed: ${originalErr.message}`);

    // Upload thumbnail (JPEG 300x300)
    const { error: thumbErr } = await supabase.storage
      .from(this.bucketName)
      .upload(thumbnailKey, thumbnailBuffer, { cacheControl: '3600', contentType: 'image/jpeg', upsert: false });
    if (thumbErr) throw new ForbiddenException(`Upload failed: ${thumbErr.message}`);

    const thumbnail = await this.prisma.file.create({
      data: {
        ownerId,
        path: thumbnailKey,
        name: file.originalname,
        size: thumbnailBuffer.length,
        extension: 'jpg',
        mime: 'image/jpeg',
        type: type ?? undefined,
        fileableId: typeof fileableId === 'bigint' ? fileableId : (fileableId != null ? BigInt(fileableId) : undefined),
        fileableType: typeof fileableType === 'bigint' ? fileableType : (fileableType != null ? BigInt(fileableType) : undefined),
      },
    });

    const originalUrl = await this.getPublicUrl(originalKey);
    const thumbnailUrl = await this.getPublicUrl(thumbnailKey);

    return { thumbnail, originalUrl, thumbnailUrl };
  }

  // Delete both original and thumbnail objects and soft-delete the DB row
  async removeThumbnailPairById(id: number, user: { sub: number; role?: string }) {
    const current = await this.prisma.file.findFirst({ where: { id, deletedAt: null } });
    if (!current) throw new NotFoundException('File not found');
    if (!this.isOwnerOrAdmin(user, current.ownerId)) throw new ForbiddenException('Forbidden');

    const supabase = await this.getSupabase();
    const thumbKey = current.path;
    const originalKey = thumbKey.replace('/thumbnails/', '/original/');
    await supabase.storage.from(this.bucketName).remove([thumbKey, originalKey]);

    await this.prisma.file.update({ where: { id }, data: { deletedAt: new Date() } });
    return { ok: true };
  }
}
