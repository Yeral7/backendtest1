import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Express } from 'express';
import * as path from 'path';
import { promises as fs } from 'fs';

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

@Injectable()
export class FilesService {
  constructor(private readonly prisma: PrismaService) {}

  private getExtension(filename: string): string {
    const idx = filename.lastIndexOf('.');
    return idx >= 0 ? filename.slice(idx + 1).toLowerCase() : '';
  }

  private isOwnerOrAdmin(user: { sub: number; role?: string }, ownerId: number): boolean {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return Number(user.sub) === Number(ownerId);
  }

  async create(params: CreateParams) {
    const { ownerId, file, type } = params;
    if (!file) throw new NotFoundException('File not provided');

    const relPath = file.path; // e.g., 'upload/xyz' as set by Multer dest
    const name = file.originalname;
    const mime = file.mimetype;
    const size = file.size;
    const extension = this.getExtension(name);

    const created = await this.prisma.file.create({
      data: {
        ownerId,
        path: relPath,
        name,
        size,
        extension,
        mime,
        type: type ?? undefined,
      },
    });
    return created;
  }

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
      const targetAbs = path.resolve(current.path);
      const newAbs = path.resolve(file.path);

      // Overwrite existing file with the new upload
      try {
        await fs.unlink(targetAbs).catch(() => {});
        await fs.rename(newAbs, targetAbs);
      } catch {
        // Fallback: copy then remove tmp
        const buf = await fs.readFile(newAbs);
        await fs.writeFile(targetAbs, buf);
        await fs.unlink(newAbs).catch(() => {});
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

  async remove(params: RemoveParams) {
    const { id, user } = params;
    const current = await this.prisma.file.findFirst({ where: { id, deletedAt: null } });
    if (!current) throw new NotFoundException('File not found');

    if (!this.isOwnerOrAdmin(user, current.ownerId)) {
      throw new ForbiddenException('Forbidden');
    }

    const fileAbs = path.resolve(current.path);
    await fs.unlink(fileAbs).catch(() => {});

    await this.prisma.file.update({ where: { id }, data: { deletedAt: new Date() } });
    return { ok: true };
  }
}
