import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { NOTE_IMAGE_MAX_BYTES } from '@brainstormer/shared';
import type { Response } from 'express';
import { CurrentUserId } from '../auth/auth.decorators.js';
import { type UploadPurpose, FilesService } from './files.service.js';

@Controller('files')
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: NOTE_IMAGE_MAX_BYTES } }))
  async upload(
    @CurrentUserId() userId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Query('purpose') purpose?: string,
  ): Promise<{ id: string; url: string; contentType: string }> {
    if (!file) throw new BadRequestException('No file was uploaded');

    const target: UploadPurpose = purpose === 'avatar' ? 'avatar' : 'note';
    const stored = await this.files.upload(userId, file.buffer, target);

    return { id: stored.id, url: `/api/files/${stored.id}`, contentType: stored.contentType };
  }

  @Get(':id')
  async read(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Res() response: Response,
  ): Promise<void> {
    const url = await this.files.signedUrlFor(userId, id);
    response.redirect(302, url);
  }
}
