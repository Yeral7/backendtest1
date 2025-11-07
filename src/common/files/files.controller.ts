import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  HttpStatus,
  Param,
  Post,
  Put,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ParseFilePipe, MaxFileSizeValidator, FileValidator } from '@nestjs/common';
import { FilesService } from './files.service';
import { AuthGuard } from '../../auth/auth.guard';
import { Express } from 'express';

// Custom validator that works with memory or disk storage by checking MIME and file extension
class AllowFileTypesValidator extends FileValidator<{ mimes?: string[]; exts?: string[] }> {
  isValid(file?: Express.Multer.File): boolean | Promise<boolean> {
    if (!file) return false;
    const mime = (file.mimetype || '').toLowerCase();
    const name = (file.originalname || '').toLowerCase();
    const dotIdx = name.lastIndexOf('.');
    const ext = dotIdx >= 0 ? name.slice(dotIdx + 1) : '';
    const { mimes = [], exts = [] } = this.validationOptions || {};

    const mimeOk = mimes.length === 0 || mimes.includes(mime);
    const extOk = exts.length === 0 || exts.includes(ext);

    // Accept if either MIME or extensions for an allow list 
    return mimeOk || extOk;
  }

  buildErrorMessage(file: any): string {
    const { mimes = [], exts = [] } = this.validationOptions || {};
    const expected = [
      ...mimes,
      ...exts.map((e) => `.${e}`),
    ].join(', ');
    return `Validation failed (current file type is ${file?.mimetype ?? 'unknown'}, expected one of: ${expected})`;
  }
}

// Handles generic file upload/update/delete endpoints (secured by AuthGuard)
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  // POST /api/v1/files
  @UseGuards(AuthGuard)
  @Post()
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @Req() req: any,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }),
          new AllowFileTypesValidator({
            mimes: ['image/png', 'image/jpeg', 'application/pdf'],
            exts: ['png', 'jpg', 'jpeg', 'pdf'],
          }),
        ],
        errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      })
    )
    file: Express.Multer.File,
    // Optional logical type tag to categorize the file
    @Body('type') type?: string,
  ) {
    // Owner is inferred from the authenticated user (JWT via AuthGuard)
    const ownerId = Number(req.user?.sub);
    if (!ownerId || Number.isNaN(ownerId)) {
      throw new ForbiddenException('Invalid user context');
    }
    return this.filesService.create({ ownerId, file, type });
  }

  // PUT /api/v1/files/:id
  @UseGuards(AuthGuard)
  @Put(':id')
  @UseInterceptors(FileInterceptor('file'))
  async update(
    @Param('id') id: string,
    @Req() req: any,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }),
          new AllowFileTypesValidator({
            mimes: ['image/png', 'image/jpeg', 'application/pdf'],
            exts: ['png', 'jpg', 'jpeg', 'pdf'],
          }),
        ],
        errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        fileIsRequired: false,
      })
    )
    file: Express.Multer.File | undefined,
    @Body() body: any,
  ) {
    const user = req.user;
    // When replace=true and a file is provided, the stored object is overwritten (same path)
    const replace = body?.replace === true || body?.replace === 'true';
    // Optional metadata updates
    const name = body?.name as string | undefined;
    const type = body?.type as string | undefined;
    return this.filesService.update({ id: Number(id), user, file, replace, name, type });
  }

  // DELETE /api/v1/files/:id
  @UseGuards(AuthGuard)
  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: any) {
    // Removes from storage and soft-deletes the DB row
    return this.filesService.remove({ id: Number(id), user: req.user });
  }
}
